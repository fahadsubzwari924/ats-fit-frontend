import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ButtonDirective, DialogComponent, IconComponent, JobStatus } from '@shared/design-system';
import { ApiErrorService } from '@shared/services/api-error.service';
import { FOLLOW_UP_DAYS, JOB_DESCRIPTION_MAX } from '../../constants/tailoring.constants';
import { JobRecord } from '../../models/job.model';
import { JobsService } from '../../services/jobs.service';
import { addDays, shortDate, toDateInput } from '../../utils/relative-time.util';

interface StageOption {
  id: 'saved' | 'applied' | 'interviewing' | 'offer';
  label: string;
  status: JobStatus;
}

const STAGE_OPTIONS: readonly StageOption[] = [
  { id: 'saved', label: 'Saved', status: 'wishlist' },
  { id: 'applied', label: 'Applied', status: 'applied' },
  { id: 'interviewing', label: 'Interviewing', status: 'screening' },
  { id: 'offer', label: 'Offer', status: 'offer_received' },
];

/** "Track a job": a job applied to outside Tairly. Only company and position are needed. */
@Component({
  selector: 'app-track-job-dialog',
  standalone: true,
  imports: [FormsModule, ButtonDirective, DialogComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .tj { display: flex; flex-direction: column; gap: var(--space-4); }
    .tj__two { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-3); }
    .tj__label { margin: 0 0 var(--space-1); font-size: 13px; line-height: 20px; font-weight: 500; }
    .tj__sep { margin: 0; padding-top: var(--space-3); border-top: 1px solid var(--border); font-size: 12px; line-height: 18px; font-weight: 600; letter-spacing: 0.04em; text-transform: uppercase; color: var(--text-muted); }
    .tj__note { margin: 0; font-size: 12px; line-height: 18px; color: var(--text-muted); }
    textarea, input { width: 100%; box-sizing: border-box; }
    @media (max-width: 560px) { .tj__two { grid-template-columns: 1fr; } }
  `,
  template: `
    <app-dialog
      title="Track a job"
      description="For a job you applied to outside Tairly. Only company and position are needed."
      [dismissible]="false"
      (closed)="closed.emit()"
    >
      <form id="track-job-form" class="tj" (ngSubmit)="submit()" novalidate>
        <div class="tj__two">
          <div class="tl-field">
            <label class="tl-field__label" for="tj-company">Company</label>
            <div class="tl-input tl-input--md"><input class="tl-input__control" id="tj-company" name="company" placeholder="e.g. Northwind Cloud" [(ngModel)]="company" required maxlength="200" data-autofocus /></div>
          </div>
          <div class="tl-field">
            <label class="tl-field__label" for="tj-position">Position</label>
            <div class="tl-input tl-input--md"><input class="tl-input__control" id="tj-position" name="position" placeholder="e.g. Backend Engineer" [(ngModel)]="position" required maxlength="200" /></div>
          </div>
        </div>

        <div>
          <p class="tj__label" id="tj-stage">Stage</p>
          <div class="tl-seg tl-seg--sm tl-seg--block" role="radiogroup" aria-labelledby="tj-stage">
            @for (option of stages; track option.id) {
              <button
                type="button"
                role="radio"
                class="tl-seg__item"
                [class.tl-seg__item--on]="stage() === option.id"
                [attr.aria-checked]="stage() === option.id"
                (click)="stage.set(option.id)"
              >{{ option.label }}</button>
            }
          </div>
        </div>

        @if (stage() !== 'saved') {
          <div class="tl-field">
            <label class="tl-field__label" for="tj-applied">Applied on</label>
            <div class="tl-input tl-input--md"><input class="tl-input__control" id="tj-applied" type="date" name="appliedOn" [max]="today" [ngModel]="appliedOn()" (ngModelChange)="appliedOn.set($event)" /></div>
          </div>
          @if (stage() === 'applied') {
            <div class="tl-check tl-check--md">
              <span class="tl-check__box">
                <input id="tj-remind" class="tl-check__input" type="checkbox" name="remind" [(ngModel)]="remind" />
                <span class="tl-check__mark" aria-hidden="true"><app-icon name="check" [size]="12" [strokeWidth]="3" class="tl-check__tick" /></span>
              </span>
              <span class="tl-check__text">
                <label class="tl-check__label" for="tj-remind">Remind me to follow up in {{ followUpDays }} days</label>
                <span class="tl-check__desc">{{ reminderLine() }}, on Home and in your jobs</span>
              </span>
            </div>
          }
        }

        <p class="tj__sep">Optional</p>
        <div class="tl-field">
          <label class="tl-field__label" for="tj-url">Job link</label>
          <div class="tl-input tl-input--md"><input class="tl-input__control" id="tj-url" type="url" name="url" placeholder="Paste the job post link" [(ngModel)]="jobUrl" /></div>
          <p class="tl-field__hint">Saved with the job so you can find the post again. We don’t read it.</p>
        </div>
        <div class="tl-field">
          <label class="tl-field__label" for="tj-desc">Job description</label>
          <div class="tl-textarea tl-textarea--md"><textarea class="tl-textarea__control" id="tj-desc" rows="3" name="desc" placeholder="Paste the job description" [maxlength]="maxLength" [(ngModel)]="jobDescription"></textarea></div>
          <p class="tl-field__hint">Add it if you want a fit check or a tailored resume later.</p>
        </div>
        <p class="tj__note">Salary, source, people and notes can wait. Add them on the job page any time.</p>
        @if (error()) {
          <p class="tl-field__error" role="alert">{{ error() }}</p>
        }
      </form>
      <div dialogFooter style="display: contents">
        <button appButton variant="ghost" type="button" (click)="closed.emit()">Cancel</button>
        <button appButton variant="primary" type="submit" form="track-job-form" [loading]="saving()">Track job</button>
      </div>
    </app-dialog>
  `,
})
export class TrackJobDialogComponent {
  readonly closed = output<void>();
  readonly tracked = output<JobRecord>();

  private readonly jobsService = inject(JobsService);
  private readonly apiError = inject(ApiErrorService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly stages = STAGE_OPTIONS;
  protected readonly followUpDays = FOLLOW_UP_DAYS;
  protected readonly maxLength = JOB_DESCRIPTION_MAX;
  protected readonly today = toDateInput(new Date());
  protected readonly stage = signal<StageOption['id']>('applied');
  protected readonly appliedOn = signal(this.today);
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected company = '';
  protected position = '';
  protected remind = true;
  protected jobUrl = '';
  protected jobDescription = '';

  protected readonly reminderLine = computed(() => {
    const date = this.appliedOn() ? localNoon(this.appliedOn()) : new Date();
    return shortDate(addDays(date, FOLLOW_UP_DAYS).toISOString());
  });

  protected submit(): void {
    const companyName = this.company.trim();
    const jobPosition = this.position.trim();
    if (!companyName || !jobPosition) {
      this.error.set('Add the company and the position.');
      return;
    }
    const option = STAGE_OPTIONS.find((o) => o.id === this.stage())!;
    const applied = option.id === 'saved' ? null : localNoon(this.appliedOn() || this.today);
    this.error.set('');
    this.saving.set(true);
    this.jobsService
      .track({
        companyName,
        jobPosition,
        status: option.status,
        appliedAt: applied?.toISOString(),
        followUpDate: option.id === 'applied' && this.remind && applied ? addDays(applied, FOLLOW_UP_DAYS).toISOString() : undefined,
        jobUrl: this.jobUrl.trim(),
        jobDescription: this.jobDescription.trim(),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (job) => {
          this.saving.set(false);
          this.tracked.emit(job);
        },
        error: (error) => {
          this.saving.set(false);
          this.error.set(this.apiError.parse(error).message);
        },
      });
  }
}

function localNoon(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day, 12);
}
