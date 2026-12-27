import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FeatureType } from '@core/enums/feature-type.enum';
import { QuotaState } from '@core/states/quota.state';
import { UserState } from '@core/states/user.state';
import { ButtonDirective, IconComponent, SpinnerComponent } from '@shared/design-system';
import { ResumePaper } from '../../models/resume-paper.model';

/** The end of setup: what we have now, and the one thing to do next. */
@Component({
  selector: 'app-ready-panel',
  standalone: true,
  imports: [DatePipe, ButtonDirective, IconComponent, SpinnerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['../../styles/onboarding-panel.scss', './ready-panel.component.scss'],
  template: `
    <div class="heading">
      <span class="status-line"><app-icon name="check-circle" />Setup done</span>
      <h1 class="title">Your resume is ready{{ firstName() ? ', ' + firstName() : '' }}</h1>
      <p class="muted">Tairly starts from this resume for every job.</p>
    </div>

    <div class="stats-block">
      <div class="stats">
        @if (resume().questions.total > 0) {
          <div class="stat">
            <p class="stat__value">{{ resume().questions.withAnswer }} of {{ resume().questions.total }}</p>
            <p class="small muted">numbers added</p>
          </div>
        }
        <div class="stat">
          <p class="stat__value">{{ resume().experience.length }}</p>
          <p class="small muted">{{ resume().experience.length === 1 ? 'role' : 'roles' }}</p>
        </div>
        <div class="stat">
          <p class="stat__value">{{ resume().skills.flat.length }}</p>
          <p class="small muted">{{ resume().skills.flat.length === 1 ? 'skill' : 'skills' }}</p>
        </div>
      </div>
      @if (openQuestions() > 0) {
        <p class="small muted">
          {{ openQuestions() }} more {{ openQuestions() === 1 ? 'question' : 'questions' }} on Home whenever you like.
        </p>
      }
      @if (rewriting()) {
        <p class="small muted rewriting" role="status">
          <app-spinner [size]="14" label="Rewriting" />
          Writing your answers into those lines. You don't need to wait.
        </p>
      } @else if (resume().enrichment.status === 'failed') {
        <p class="small muted">We couldn't rewrite those lines yet. Your answers are saved, and we use them when you tailor.</p>
      }
    </div>

    <div class="next">
      <p class="eyebrow">Next · about 1 minute</p>
      <p class="next__title">Tailor your first resume</p>
      <p class="muted">
        On Home, paste a job link or description. We match your resume to it and show every change.
      </p>
      <button appButton variant="primary" size="lg" block type="button" [loading]="busy()" (click)="goHome.emit()">
        Go to Home
      </button>
    </div>

    @if (!isPro()) {
      @if (quota(); as q) {
        <p class="small muted">
          Free plan · {{ q.remaining }} of {{ q.allowed }} tailored resumes left this month, resets {{ q.resetDate | date: 'MMM d' }}
        </p>
      }
    }
  `,
})
export class ReadyPanelComponent {
  readonly resume = input.required<ResumePaper>();
  readonly busy = input(false);

  readonly goHome = output<void>();

  protected readonly quota = inject(QuotaState).quotaFor(FeatureType.RESUME_GENERATION);
  protected readonly isPro = inject(UserState).isPremiumUser;

  protected readonly firstName = computed(() => this.resume().contact.name?.trim().split(/\s+/)[0] ?? '');
  protected readonly rewriting = computed(() => ['queued', 'processing'].includes(this.resume().enrichment.status));
  protected readonly openQuestions = computed(() => {
    const counts = this.resume().questions;
    return counts.skipped + counts.unanswered;
  });
}
