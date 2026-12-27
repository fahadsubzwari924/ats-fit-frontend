import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { IconComponent } from '../icon/icon.component';
import { TairlyIconName } from '../icon/tairly-icons.constants';
import { uniqueId } from '../util/unique-id.util';

export type AlertTone = 'info' | 'success' | 'warning' | 'danger' | 'neutral';

const TONE_ICON: Record<AlertTone, TairlyIconName> = {
  info: 'info',
  success: 'check-circle',
  warning: 'alert-triangle',
  danger: 'alert-circle',
  neutral: 'info',
};

/** Inline message where a task lives: what happened and what to do next. */
@Component({
  selector: 'app-alert',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': "'tl-alert tl-alert--' + tone()",
    '[attr.role]': "tone() === 'danger' ? 'alert' : 'status'",
    '[attr.aria-labelledby]': 'title() ? titleId : null',
  },
  template: `
    <span class="tl-alert__icon"><app-icon [name]="icon()" [size]="18" /></span>
    <div class="tl-alert__content">
      @if (title()) {
        <p class="tl-alert__title" [id]="titleId">{{ title() }}</p>
      }
      <div class="tl-alert__body"><ng-content /></div>
    </div>
  `,
})
export class AlertComponent {
  readonly tone = input<AlertTone>('info');
  readonly title = input('');

  protected readonly titleId = uniqueId('tl-alert');
  protected readonly icon = computed(() => TONE_ICON[this.tone()]);
}
