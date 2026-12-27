import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { IconComponent } from '../icon/icon.component';
import { TairlyIconName } from '../icon/tairly-icons.constants';

export type ProgressStepStatus = 'done' | 'active' | 'pending' | 'failed';

export interface ProgressStep {
  id: string;
  label: string;
  status: ProgressStepStatus;
  detail?: string;
}

const STEP_META: Record<ProgressStepStatus, { icon: TairlyIconName; sr: string }> = {
  done: { icon: 'check-circle', sr: 'done' },
  active: { icon: 'loader', sr: 'in progress' },
  pending: { icon: 'circle', sr: 'not started' },
  failed: { icon: 'x-circle', sr: 'failed' },
};

/** Named stages of work that runs on its own (reading a file, tailoring). No fake percentages. */
@Component({
  selector: 'app-progress-steps',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ol class="tl-steps" [attr.aria-label]="label()" [attr.aria-busy]="running() || null">
      @for (step of steps(); track step.id) {
        <li
          [class]="'tl-steps__item tl-steps__item--' + step.status"
          [attr.aria-current]="step.status === 'active' ? 'step' : null"
        >
          <span class="tl-steps__marker" aria-hidden="true">
            @if (step.status === 'active') {
              <span class="tl-spinner"><app-icon name="loader" [size]="16" [strokeWidth]="2" /></span>
            } @else {
              <app-icon [name]="meta[step.status].icon" [size]="16" [strokeWidth]="2" />
            }
          </span>
          <div class="tl-steps__body">
            <div class="tl-steps__row">
              <span class="tl-steps__label">
                {{ step.label }}<span class="tl-sr-only">, {{ meta[step.status].sr }}</span>
              </span>
            </div>
            @if (step.detail) {
              <p class="tl-steps__detail">{{ step.detail }}</p>
            }
          </div>
        </li>
      }
    </ol>
  `,
})
export class ProgressStepsComponent {
  readonly steps = input.required<readonly ProgressStep[]>();
  readonly label = input('Progress');

  protected readonly meta = STEP_META;
  protected readonly running = computed(() => this.steps().some((step) => step.status === 'active'));
}
