import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { ButtonDirective, IconComponent } from '@shared/design-system';
import { ResumePaper } from '../../models/resume-paper.model';
import { ONBOARDING_QUESTION_LIMIT } from '../../constants/onboarding.constants';

/** Step 2, done: what we found, so the user can confirm it before we ask anything. */
@Component({
  selector: 'app-review-panel',
  standalone: true,
  imports: [ButtonDirective, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: '../../styles/onboarding-panel.scss',
  template: `
    <div class="heading">
      <span class="status-line"><app-icon name="check-circle" />We read {{ resume().file.fileName }}</span>
      <h1 class="title">Does this look right?</h1>
    </div>

    <div class="facts">
      <div class="fact">
        <app-icon name="briefcase" />
        <div class="fact__body">
          <strong>{{ plural(roles().length, 'role') }}</strong>
          <span class="small muted">{{ companies() }}</span>
        </div>
      </div>
      <div class="fact">
        <app-icon name="hash" />
        <div class="fact__body">
          <strong>{{ plural(skills().length, 'skill') }}</strong>
          @if (skills().length) {
            <div class="chips">
              @for (skill of skills(); track skill) {
                <span class="tl-tag tl-tag--sm">{{ skill }}</span>
              }
            </div>
          }
        </div>
      </div>
      <div class="fact">
        <app-icon name="target" />
        <div class="fact__body">
          @if (questionCount() > 0) {
            <strong>{{ plural(questionCount(), 'bullet') }} could be stronger</strong>
            <span class="small muted">{{ questionNote() }}</span>
          } @else if (resume().questionsStatus === 'failed') {
            <strong>We couldn't pick out bullets to improve</strong>
            <span class="small muted">You can still tailor resumes. We'll try again from Home.</span>
          } @else {
            <strong>Your bullets already carry numbers</strong>
            <span class="small muted">Nothing to ask you right now.</span>
          }
        </div>
      </div>
    </div>

    <div class="actions">
      <button appButton variant="primary" size="lg" block type="button" [loading]="busy()" (click)="confirm.emit()">
        Looks right, continue
      </button>
      <button appButton variant="ghost" size="md" type="button" [disabled]="busy()" (click)="changeFile.emit()">
        Use a different file
      </button>
    </div>
  `,
})
export class ReviewPanelComponent {
  readonly resume = input.required<ResumePaper>();
  readonly busy = input(false);

  readonly confirm = output<void>();
  readonly changeFile = output<void>();

  protected readonly roles = computed(() => this.resume().experience);
  protected readonly skills = computed(() => this.resume().skills.flat);
  protected readonly questionCount = computed(() => this.resume().questions.total);
  protected readonly companies = computed(() =>
    this.roles()
      .map((role) => role.company)
      .filter(Boolean)
      .join(' · '),
  );
  protected readonly questionNote = computed(() => {
    const total = this.questionCount();
    const asked = Math.min(total, ONBOARDING_QUESTION_LIMIT);
    return total > asked
      ? `Numbered on the page. Next, we ask about the ${asked} that matter most.`
      : 'Numbered on the page. Next, we ask you about them.';
  });

  protected plural(count: number, word: string): string {
    return `${count} ${word}${count === 1 ? '' : 's'}`;
  }
}
