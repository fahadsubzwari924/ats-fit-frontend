import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { AlertComponent, ButtonDirective, IconComponent, ProgressStepsComponent } from '@shared/design-system';
import { OnboardingService } from '@features/onboarding/services/onboarding.service';
import { READING_FAILURE_COPY } from '@features/onboarding/constants/onboarding.constants';
import { readingSteps } from '@features/onboarding/constants/reading-steps.util';
import { ResumePaperReading } from '@features/onboarding/models/resume-paper.model';
import { MyResumeStore } from '../my-resume.store';
import { dayDate } from '../utils/resume-dates.util';

/** The aside while a new file is read, then "Check what we found". */
@Component({
  selector: 'app-resume-reading-panel',
  standalone: true,
  imports: [AlertComponent, ButtonDirective, IconComponent, ProgressStepsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './side-panel.scss',
  template: `
    <aside class="tl-card sp" aria-labelledby="rd-title">
      @if (failure(); as copy) {
        <app-progress-steps [steps]="steps()" label="Reading progress" />
        <app-alert tone="danger" [title]="copy.title">{{ copy.body }}</app-alert>
        <div class="sp__stack">
          @if (copy.canRetry) {
            <button appButton variant="primary" size="lg" block type="button" [loading]="retrying()" (click)="retry()">Try again</button>
          }
          @if (archived(); as past) {
            <p class="small muted">You can restore {{ past.fileName }} from Past resumes until {{ until(past.restorableUntil) }}.</p>
          }
        </div>
      } @else if (store.isReading()) {
        <div class="sp__head">
          <h2 id="rd-title" class="sp__title">Reading your new resume</h2>
          <p class="muted">About 1 minute. You can leave this page. New tailoring waits until it's ready.</p>
        </div>
        <app-progress-steps [steps]="steps()" label="Reading progress" />
        @if (archived(); as past) {
          <p class="small muted sp__it">
            <app-icon name="archive" [size]="14" />
            <span>{{ past.fileName }} is in Past resumes. Restore it until {{ until(past.restorableUntil) }}.</span>
          </p>
        }
      } @else {
        <div class="sp__head">
          <h2 id="rd-title" class="sp__title">Check what we found</h2>
          <p class="muted">The page on the left is what we read. Every tailoring will start from it.</p>
        </div>
        @if (found(); as f) {
          <div class="sp__steps">
            <div class="sp__step">
              <span class="sp__stepicon"><app-icon name="briefcase" [size]="16" /></span>
              <span><strong>{{ f.roles }} {{ f.roles === 1 ? 'role' : 'roles' }}</strong><br /><span class="small muted">{{ f.companies }}</span></span>
            </div>
            <div class="sp__step">
              <span class="sp__stepicon"><app-icon name="hash" [size]="16" /></span>
              <span><strong>{{ f.skills }} {{ f.skills === 1 ? 'skill' : 'skills' }}</strong><br /><span class="small muted">{{ f.skillLine }}</span></span>
            </div>
            <div class="sp__step">
              <span class="sp__stepicon"><app-icon name="target" [size]="16" /></span>
              <span>
                <strong>{{ f.weak }} {{ f.weak === 1 ? 'line could' : 'lines could' }} be stronger</strong><br />
                <span class="small muted">Underlined on the page. Next, a short question for each.</span>
              </span>
            </div>
          </div>
        }
        <div class="sp__stack">
          <button appButton variant="primary" size="lg" block type="button" (click)="looksRight()">Looks right</button>
          @if (left() > 0) {
            <button appButton variant="ghost" size="md" type="button" (click)="store.replacing.set(true)">
              Something wrong? Choose another file
            </button>
            <p class="small muted">Uses 1 more replacement · {{ left() }} left this month</p>
          }
        </div>
      }
    </aside>
  `,
})
export class ResumeReadingPanelComponent {
  protected readonly store = inject(MyResumeStore);
  private readonly onboarding = inject(OnboardingService);

  protected readonly retrying = signal(false);
  protected readonly until = dayDate;

  private readonly reading = computed(() => {
    const resume = this.store.resume();
    return resume && resume.stage !== 'done' ? (resume as ResumePaperReading) : null;
  });
  protected readonly steps = computed(() => readingSteps(this.reading()));
  protected readonly failure = computed(() => {
    const reading = this.reading();
    return reading?.stage === 'failed' ? READING_FAILURE_COPY[reading.failureReason ?? 'extraction_failed'] : null;
  });
  protected readonly archived = this.store.lastArchived;
  protected readonly left = computed(() => {
    const q = this.store.quota();
    return q ? Math.max(0, q.limit - q.used) : 0;
  });
  protected readonly found = computed(() => {
    const paper = this.store.paper();
    if (!paper) return null;
    const skills = paper.skills.flat;
    const weak = paper.experience.reduce((n, r) => n + r.bullets.filter((b) => b.questionId && !b.answered).length, 0);
    return {
      roles: paper.experience.length,
      companies: paper.experience.map((r) => r.company).filter(Boolean).join(' · '),
      skills: skills.length,
      skillLine: skills.length > 4 ? `${skills.slice(0, 4).join(', ')} and ${skills.length - 4} more` : skills.join(', '),
      weak,
    };
  });

  protected looksRight(): void {
    this.store.checkFound.set(false);
    if (this.store.counts().open) this.store.tab.set('numbers');
  }

  protected retry(): void {
    const reading = this.reading();
    if (!reading) return;
    this.retrying.set(true);
    this.onboarding.retryRead(reading.file.extractId).subscribe({
      next: () => {
        this.retrying.set(false);
        this.store.afterReplace();
      },
      error: () => this.retrying.set(false),
    });
  }
}
