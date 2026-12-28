import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { IconButtonDirective } from '../button/icon-button.directive';
import { IconComponent } from '../icon/icon.component';
import { uniqueId } from '../util/unique-id.util';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Modal dialog (design system `Dialog`, `.tl-layer` + `.tl-dialog`). Render it
 * with `@if`; it traps focus, closes on Escape and gives focus back on close.
 * Footer buttons go in an element with `dialogFooter`.
 */
@Component({
  selector: 'app-dialog',
  standalone: true,
  imports: [IconButtonDirective, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents', '(keydown)': 'onKey($event)' },
  template: `
    <div class="tl-layer">
      <div class="tl-scrim" aria-hidden="true" (click)="dismissible() && closed.emit()"></div>
      <div
        #panel
        [attr.role]="role()"
        aria-modal="true"
        tabindex="-1"
        [attr.aria-labelledby]="id + '-title'"
        [attr.aria-describedby]="description() ? id + '-desc' : null"
        [class]="'tl-dialog tl-dialog--' + size()"
      >
        <header class="tl-dialog__header">
          <div class="tl-dialog__heading">
            <h2 [id]="id + '-title'" class="tl-dialog__title">{{ title() }}</h2>
            @if (description()) {
              <p [id]="id + '-desc'" class="tl-dialog__desc">{{ description() }}</p>
            }
          </div>
          <button appIconButton size="sm" type="button" class="tl-dialog__close" aria-label="Close" (click)="closed.emit()">
            <app-icon name="x" [size]="16" />
          </button>
        </header>
        <div class="tl-dialog__body"><ng-content /></div>
        <footer class="tl-dialog__footer"><ng-content select="[dialogFooter]" /></footer>
      </div>
    </div>
  `,
})
export class DialogComponent implements OnInit, OnDestroy {
  readonly title = input.required<string>();
  readonly description = input('');
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  readonly role = input<'dialog' | 'alertdialog'>('dialog');
  /** Clicking outside closes it. Off for forms people might lose. */
  readonly dismissible = input(true);
  readonly closed = output<void>();

  protected readonly id = uniqueId('tl-dialog');
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');
  private readonly document = inject(DOCUMENT);
  private returnFocus: HTMLElement | null = null;

  ngOnInit(): void {
    this.returnFocus = this.document.activeElement as HTMLElement | null;
    this.document.body.style.overflow = 'hidden';
    setTimeout(() => {
      const panel = this.panel().nativeElement;
      const target = panel.querySelector<HTMLElement>('[data-autofocus]') ?? panel.querySelector<HTMLElement>('.tl-dialog__body ' + FOCUSABLE);
      (target ?? panel).focus();
    });
  }

  ngOnDestroy(): void {
    this.document.body.style.overflow = '';
    const target = this.returnFocus;
    setTimeout(() => target?.focus?.());
  }

  protected onKey(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.stopPropagation();
      this.closed.emit();
      return;
    }
    if (event.key !== 'Tab') return;
    const items = Array.from(this.panel().nativeElement.querySelectorAll<HTMLElement>(FOCUSABLE));
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && this.document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && this.document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
}
