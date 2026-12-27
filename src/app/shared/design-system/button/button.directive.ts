import { booleanAttribute, computed, Directive, input } from '@angular/core';
import { ButtonVariant, ControlSize } from './button-variant.type';

/**
 * Tairly button styles on a native `<button>` or `<a>`.
 * One `primary` per view; everything else is `secondary`, `ghost` or `link`.
 *
 *   <button appButton variant="primary">Tailor resume</button>
 */
@Directive({
  selector: 'button[appButton], a[appButton]',
  standalone: true,
  host: {
    '[class]': 'classes()',
    '[attr.aria-busy]': 'loading() || null',
    '[attr.aria-disabled]': 'loading() || null',
  },
})
export class ButtonDirective {
  readonly variant = input<ButtonVariant>('secondary');
  readonly size = input<ControlSize>('md');
  readonly block = input(false, { transform: booleanAttribute });
  readonly loading = input(false, { transform: booleanAttribute });

  protected readonly classes = computed(() =>
    [
      'tl-btn',
      `tl-btn--${this.variant()}`,
      `tl-btn--${this.size()}`,
      this.block() ? 'tl-btn--block' : '',
      this.loading() ? 'tl-btn--loading' : '',
    ]
      .filter(Boolean)
      .join(' '),
  );
}
