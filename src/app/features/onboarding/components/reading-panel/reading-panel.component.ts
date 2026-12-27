import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import {
  AlertComponent,
  ButtonDirective,
  ProgressStep,
  ProgressStepsComponent,
} from '@shared/design-system';
import { READING_FAILURE_COPY, READING_STAGES } from '../../constants/onboarding.constants';
import { ResumePaperReading } from '../../models/resume-paper.model';

/**
 * Step 2, while we read: the real stages from the server, no percentage.
 * A failed read says why and what to do; a slow one offers to check again.
 */
@Component({
  selector: 'app-reading-panel',
  standalone: true,
  imports: [AlertComponent, ButtonDirective, ProgressStepsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: '../../styles/onboarding-panel.scss',
  template: `
    <div class="heading">
      <p class="eyebrow">Step 2 of 3{{ fileName() ? ' · ' + fileName() : '' }}</p>
      <h1 class="title">{{ failure() ? 'We hit a problem' : 'Reading your resume' }}</h1>
      @if (!failure()) {
        <p class="muted">Usually under a minute. What we find shows up on the page.</p>
      }
    </div>

    <app-progress-steps [steps]="steps()" label="Reading progress" />

    @if (failure(); as copy) {
      <app-alert tone="danger" [title]="copy.title">{{ copy.body }}</app-alert>
      <div class="actions">
        @if (copy.canRetry) {
          <button appButton variant="primary" size="lg" block type="button" [loading]="busy()" (click)="retry.emit()">
            Try again
          </button>
        }
        <button
          appButton
          [variant]="copy.canRetry ? 'ghost' : 'primary'"
          size="lg"
          block
          type="button"
          (click)="changeFile.emit()"
        >
          Use a different file
        </button>
      </div>
    } @else if (slow()) {
      <app-alert tone="info" title="This is taking longer than usual">
        We're still reading. You can wait here, or check again in a moment.
      </app-alert>
      <button appButton variant="secondary" size="lg" block type="button" (click)="checkAgain.emit()">Check again</button>
    }
  `,
})
export class ReadingPanelComponent {
  readonly reading = input<ResumePaperReading | null>(null);
  /** We stopped asking after a few minutes. */
  readonly slow = input(false);
  readonly busy = input(false);

  readonly retry = output<void>();
  readonly changeFile = output<void>();
  readonly checkAgain = output<void>();

  protected readonly fileName = computed(() => this.reading()?.file.fileName ?? '');

  protected readonly failure = computed(() => {
    const reading = this.reading();
    if (reading?.stage !== 'failed') return null;
    return READING_FAILURE_COPY[reading.failureReason ?? 'extraction_failed'];
  });

  protected readonly steps = computed<ProgressStep[]>(() => {
    const stage = this.reading()?.stage ?? 'queued';
    const failed = stage === 'failed';
    const current = READING_STAGES.findIndex((s) => s.id === stage);
    return READING_STAGES.map((s, i) => {
      if (failed) return { id: s.id, label: s.label, status: 'pending' as const };
      if (stage === 'done' || i < current) return { id: s.id, label: s.label, status: 'done' as const };
      // Queued: the first stage is about to start.
      const isActive = i === current || (current === -1 && i === 0);
      return isActive
        ? { id: s.id, label: s.label, status: 'active' as const, detail: s.detail }
        : { id: s.id, label: s.label, status: 'pending' as const };
    });
  });
}
