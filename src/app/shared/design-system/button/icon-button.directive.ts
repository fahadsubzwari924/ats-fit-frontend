import { computed, Directive, input } from '@angular/core';
import { ControlSize } from './button-variant.type';

/**
 * Icon-only button. Always give it an `aria-label`.
 *
 *   <button appIconButton aria-label="Close"><app-icon name="x" /></button>
 */
@Directive({
  selector: 'button[appIconButton], a[appIconButton]',
  standalone: true,
  host: { '[class]': 'classes()' },
})
export class IconButtonDirective {
  readonly size = input<ControlSize>('md');
  readonly tone = input<'plain' | 'secondary' | 'primary'>('plain');

  protected readonly classes = computed(() =>
    ['tl-iconbtn', `tl-iconbtn--${this.size()}`, this.tone() === 'plain' ? '' : `tl-btn--${this.tone()}`]
      .filter(Boolean)
      .join(' '),
  );
}
