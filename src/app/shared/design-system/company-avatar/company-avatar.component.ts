import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Company initials in a soft square (design system `.tl-javatar`). */
@Component({
  selector: 'app-company-avatar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': "'tl-javatar tl-javatar--' + size()", 'aria-hidden': 'true' },
  template: `{{ initials() }}`,
})
export class CompanyAvatarComponent {
  readonly name = input('');
  readonly size = input<'sm' | 'md' | 'lg'>('md');

  protected readonly initials = computed(() =>
    (this.name() || '?')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word.charAt(0))
      .join('')
      .toUpperCase(),
  );
}
