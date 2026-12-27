import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { BadgeAppearance, BadgeTone } from './badge-tone.type';

/** Small status label. Pair status tones with words, never colour alone. */
@Component({
  selector: 'app-badge',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'classes()' },
  template: `<ng-content />`,
})
export class BadgeComponent {
  readonly tone = input<BadgeTone>('neutral');
  readonly appearance = input<BadgeAppearance>('soft');

  protected readonly classes = computed(
    () => `tl-badge tl-badge--${this.tone()} tl-badge--${this.appearance()}`,
  );
}
