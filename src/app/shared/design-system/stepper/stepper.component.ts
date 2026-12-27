import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { IconComponent } from '../icon/icon.component';

export type StepperStatus = 'complete' | 'current' | 'upcoming' | 'error';

export interface StepperStep {
  label: string;
  status: StepperStatus;
  description?: string;
}

const STATUS_TEXT: Record<StepperStatus, string> = {
  complete: 'Completed',
  current: 'Current step',
  upcoming: 'Not started',
  error: 'Needs attention',
};

/** Where someone is in a fixed sequence of steps (setup, checkout). */
@Component({
  selector: 'app-stepper',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ol
      [class]="'tl-stepper tl-stepper--' + orientation()"
      [class.tl-stepper--compact]="compact()"
      [attr.aria-label]="label()"
    >
      @for (step of steps(); track step.label; let i = $index; let last = $last) {
        <li [class]="'tl-step tl-step--' + step.status" [attr.aria-current]="step.status === 'current' ? 'step' : null">
          <span class="tl-step__body">
            <span class="tl-step__indicator" aria-hidden="true">
              @switch (step.status) {
                @case ('complete') { <app-icon name="check" [size]="14" [strokeWidth]="2.25" /> }
                @case ('error') { <app-icon name="alert-triangle" [size]="14" [strokeWidth]="2" /> }
                @default { <span class="tl-num">{{ i + 1 }}</span> }
              }
            </span>
            <span class="tl-step__text">
              <span class="tl-step__label">{{ step.label }}</span>
              <span class="tl-sr-only">, {{ statusText[step.status] }}</span>
              @if (step.description && !compact()) {
                <span class="tl-step__desc">{{ step.description }}</span>
              }
            </span>
          </span>
          @if (!last) {
            <span class="tl-step__line" aria-hidden="true"></span>
          }
        </li>
      }
    </ol>
  `,
})
export class StepperComponent {
  readonly steps = input.required<readonly StepperStep[]>();
  readonly label = input.required<string>();
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
  readonly compact = input(false);

  protected readonly statusText = STATUS_TEXT;
}
