import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  contentChild,
  effect,
  inject,
  input,
  model,
  viewChild,
} from '@angular/core';
import { uniqueId } from '../util/unique-id.util';

/** Marks the button that opens an `app-popover`. */
@Directive({ selector: '[appPopoverTrigger]', standalone: true })
export class PopoverTriggerDirective {
  readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
}

/**
 * Non-modal dialog anchored to a trigger (design system `.tl-jpop`).
 * Children with `appPopoverPanel` show inside the panel while open.
 */
@Component({
  selector: 'app-popover',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'tl-jpop',
    '(click)': 'onHostClick($event)',
    '(document:mousedown)': 'onDocument($event)',
    '(document:touchstart)': 'onDocument($event)',
    '(keydown.escape)': 'onEscape($event)',
  },
  template: `
    <ng-content />
    @if (open()) {
      <div
        #panel
        role="dialog"
        tabindex="-1"
        [id]="id"
        [attr.aria-label]="label()"
        [class]="'tl-jpop__panel tl-jpop__panel--' + align()"
        [style.width.px]="width()"
      >
        <ng-content select="[appPopoverPanel]" />
      </div>
    }
  `,
})
export class PopoverComponent {
  readonly label = input.required<string>();
  readonly align = input<'start' | 'end'>('end');
  readonly width = input<number | null>(null);
  readonly open = model(false);

  protected readonly id = uniqueId('tl-jpop');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly trigger = contentChild.required(PopoverTriggerDirective);
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');

  constructor() {
    effect(() => {
      const button = this.trigger().element.nativeElement;
      button.setAttribute('aria-haspopup', 'dialog');
      button.setAttribute('aria-expanded', String(this.open()));
      if (this.open()) button.setAttribute('aria-controls', this.id);
      else button.removeAttribute('aria-controls');
    });
    effect(() => {
      const panel = this.panel()?.nativeElement;
      if (!panel) return;
      setTimeout(() => {
        const first = panel.querySelector<HTMLElement>('input, select, textarea, button:not([disabled])');
        (first ?? panel).focus();
      });
    });
  }

  close(returnFocus = false): void {
    this.open.set(false);
    if (returnFocus) this.trigger().element.nativeElement.focus();
  }

  protected onHostClick(event: MouseEvent): void {
    if (this.trigger().element.nativeElement.contains(event.target as Node)) this.open.update((open) => !open);
  }

  protected onDocument(event: Event): void {
    if (this.open() && !this.host.nativeElement.contains(event.target as Node)) this.close();
  }

  protected onEscape(event: Event): void {
    if (!this.open()) return;
    event.stopPropagation();
    this.close(true);
  }
}
