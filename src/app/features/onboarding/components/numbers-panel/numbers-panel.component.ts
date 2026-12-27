import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import {
  AlertComponent,
  ButtonDirective,
  FieldComponent,
  FieldControlDirective,
  IconComponent,
} from '@shared/design-system';
import { OnboardingQuestion } from '../../models/onboarding-question.model';

/** Step 3 (optional): a few questions; each answer appears on its line as you type. */
@Component({
  selector: 'app-numbers-panel',
  standalone: true,
  imports: [AlertComponent, ButtonDirective, FieldComponent, FieldControlDirective, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['../../styles/onboarding-panel.scss', './numbers-panel.component.scss'],
  template: `
    <div class="heading">
      <p class="eyebrow">
        Step 3 of 3 · optional{{ total() > questions().length ? ' · ' + questions().length + ' of ' + total() + ' most useful' : '' }}
      </p>
      <h1 class="title">Add your numbers</h1>
      <p class="muted">
        Your answers go straight into the highlighted lines.
        @if (total() > questions().length) {
          The other {{ total() - questions().length }} can wait. We'll keep them on Home.
        }
      </p>
    </div>

    <div class="questions">
      @for (question of questions(); track question.id; let i = $index) {
        <div class="question">
          <div class="question__meta">
            <span class="tl-paper__pin tl-paper__pin--on" aria-hidden="true">{{ i + 1 }}</span>
            <span class="question__line">
              {{ question.companyName ? question.companyName + ' · ' : '' }}{{ question.originalBulletPoint }}
            </span>
          </div>
          <app-field [label]="question.questionText">
            <div class="tl-input tl-input--md">
              <input
                appFieldControl
                class="tl-input__control"
                type="text"
                maxlength="1000"
                [value]="answers()[question.id] || ''"
                [placeholder]="question.exampleAnswer ? 'e.g. ' + question.exampleAnswer : 'A rough number is fine'"
                (input)="answerChange.emit({ id: question.id, value: $any($event.target).value })"
              />
            </div>
          </app-field>
        </div>
      }
    </div>

    <p class="note small muted">
      <app-icon name="shield-check" [size]="16" />
      <span>We only use numbers you give us. A rough number is fine.</span>
    </p>

    @if (error(); as message) {
      <app-alert tone="danger" title="Your answers weren't saved">{{ message }}</app-alert>
    }

    <div class="actions actions--row">
      <button appButton variant="ghost" size="lg" type="button" [disabled]="busy()" (click)="skip.emit()">
        Skip for now
      </button>
      <button appButton variant="primary" size="lg" type="button" [loading]="busy()" (click)="save.emit()">
        Save and continue
      </button>
    </div>
  `,
})
export class NumbersPanelComponent {
  readonly questions = input.required<readonly OnboardingQuestion[]>();
  /** All open questions, including those left for Home. */
  readonly total = input(0);
  readonly answers = input<Readonly<Record<string, string>>>({});
  readonly busy = input(false);
  readonly error = input<string | null>(null);

  readonly answerChange = output<{ id: string; value: string }>();
  readonly save = output<void>();
  readonly skip = output<void>();
}
