import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  inject,
  input,
  signal,
} from '@angular/core';
import { IconComponent } from '../icon/icon.component';
import { uniqueId } from '../util/unique-id.util';

/** Popover width plus a margin from the window edge. */
const POPOVER_SPACE_PX = 296;

/** A small "i" button that explains one term in a popover. */
@Component({
  selector: 'app-context-help',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'tl-anchor tl-contexthelp-anchor' },
  template: `
    <span class="tl-anchor__trigger">
      <button
        type="button"
        [class]="'tl-contexthelp tl-contexthelp--' + size()"
        [attr.aria-label]="'What is ' + term() + '?'"
        aria-haspopup="dialog"
        [attr.aria-expanded]="open()"
        [attr.aria-controls]="open() ? panelId : null"
        (click)="toggle()"
      >
        <app-icon name="info" [size]="size() === 'sm' ? 14 : 16" />
      </button>
    </span>
    @if (open()) {
      <div
        [class]="'tl-float tl-float--bottom tl-popover tl-float--align-' + align()"
        role="dialog"
        [id]="panelId"
        [attr.aria-labelledby]="panelId + '-title'"
      >
        <p class="tl-popover__title" [id]="panelId + '-title'">{{ term() }}</p>
        <div class="tl-popover__body"><ng-content /></div>
      </div>
    }
  `,
})
export class ContextHelpComponent {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly term = input.required<string>();
  readonly size = input<'sm' | 'md'>('sm');

  protected readonly open = signal(false);
  protected readonly panelId = uniqueId('tl-help');
  /** Opens to the right, unless that would run past the window edge. */
  protected readonly align = signal<'start' | 'end'>('start');

  protected toggle(): void {
    if (!this.open()) {
      const left = this.host.nativeElement.getBoundingClientRect().left;
      this.align.set(left + POPOVER_SPACE_PX > window.innerWidth ? 'end' : 'start');
    }
    this.open.update((open) => !open);
  }

  @HostListener('document:mousedown', ['$event'])
  protected onOutside(event: MouseEvent): void {
    if (this.open() && !this.host.nativeElement.contains(event.target as Node)) this.open.set(false);
  }

  @HostListener('keydown.escape')
  protected onEscape(): void {
    if (!this.open()) return;
    this.open.set(false);
    this.host.nativeElement.querySelector('button')?.focus();
  }
}
