import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { BadgeComponent, ButtonDirective, ContextHelpComponent, IconComponent, ToastService } from '@shared/design-system';
import { ApiErrorService } from '@shared/services/api-error.service';
import { ResumeReplacementErrorCode } from '@core/enums/resume-replacement.enum';
import { PastResume } from '../models/my-resume.model';
import { MyResumeService } from '../services/my-resume.service';
import { MyResumeStore } from '../my-resume.store';
import { dayDate, daysLeft } from '../utils/resume-dates.util';

const RESTORE_ERRORS: Record<string, string> = {
  [ResumeReplacementErrorCode.RESTORE_OUT_OF_WINDOW]: 'The 7 days to restore this resume are over.',
  [ResumeReplacementErrorCode.RESTORE_TARGET_NOT_FOUND]: 'We couldn’t find this resume any more.',
  [ResumeReplacementErrorCode.RESUME_PROFILE_NOT_READY]: 'We’re still reading your current resume. Try again in a minute.',
};

/** In use now, then past resumes: restore within 7 days, deleted after 90. */
@Component({
  selector: 'app-past-resumes-tab',
  standalone: true,
  imports: [BadgeComponent, ButtonDirective, ContextHelpComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './past-resumes-tab.component.scss',
  template: `
    @if (store.paper(); as paper) {
      <section aria-labelledby="pr-now" class="pr__section">
        <h2 id="pr-now" class="pr__h">In use now</h2>
        <div class="tl-card pr__card pr__card--now">
          <div class="pr__main">
            <div>
              <h3 class="pr__name">{{ paper.file.fileName }}</h3>
              <p class="small muted">Uploaded {{ date(paper.file.uploadedAt) }} · every new tailoring starts from it</p>
            </div>
            @if (store.counts().total) {
              <div class="pr__progress">
                <div class="pr__row small">
                  <span>Your numbers</span>
                  <span class="muted tl-num">{{ store.counts().answered }} of {{ store.counts().total }} answered</span>
                </div>
                <div class="tl-progress tl-progress--sm">
                  <div class="tl-progress__track">
                    <div class="tl-progress__bar" [style.width.%]="(store.counts().answered / store.counts().total) * 100"></div>
                  </div>
                </div>
              </div>
              @if (store.counts().open) {
                <div class="pr__row pr__row--start">
                  <button appButton variant="primary" size="md" type="button" (click)="store.tab.set('numbers')">{{ store.answerLabel() }}</button>
                  <span class="small muted">{{ store.counts().open }} {{ store.counts().open === 1 ? 'line could' : 'lines could' }} be stronger</span>
                </div>
              }
            }
          </div>
        </div>
      </section>
    }

    <section aria-labelledby="pr-past" class="pr__section">
      <h2 id="pr-past" class="pr__h pr__hint">
        Past resumes
        <app-context-help term="Past resumes">
          When you replace a resume, the old one lands here. You can restore it for 7 days. It becomes your resume again,
          and the one in use now moves here.
        </app-context-help>
      </h2>

      @for (item of items(); track item.extractId) {
        <div class="tl-card pr__card">
          <div class="pr__main">
            <div class="pr__row pr__row--top">
              <div>
                <h3 class="pr__name">{{ item.fileName }}</h3>
                <p class="small muted">Uploaded {{ date(item.uploadedAt) }} · replaced {{ date(item.archivedAt) }}</p>
              </div>
              @if (item.canRestore) {
                <app-badge tone="neutral"><app-icon name="clock" [size]="12" /> {{ left(item) }}</app-badge>
              }
            </div>
            <p class="muted">
              @if (item.canRestore) {
                Restore it until {{ date(item.restorableUntil) }}. Jobs you already tailored keep their own copies either way.
              } @else {
                The 7 days to restore it are over. We delete it on {{ date(item.deletesAt) }}.
              }
            </p>
            <div class="pr__row pr__row--start">
              @if (item.canRestore) {
                <button
                  appButton
                  variant="secondary"
                  size="md"
                  type="button"
                  [loading]="restoring() === item.extractId"
                  [disabled]="!!restoring() || store.isReading()"
                  (click)="restore(item)"
                >
                  <app-icon name="rotate-ccw" [size]="16" /> Restore this resume
                </button>
              }
              @if (item.canDownload) {
                <button
                  appButton
                  variant="ghost"
                  size="md"
                  type="button"
                  [loading]="store.downloading() === item.extractId"
                  (click)="store.downloadPast(item)"
                >
                  <app-icon name="download" [size]="16" /> Download
                </button>
              }
            </div>
          </div>
        </div>
      } @empty {
        <p class="muted">No past resumes yet. When you replace your resume, the old one waits here for 7 days.</p>
      }
      <p class="small muted">Past resumes are deleted 90 days after you replace them.</p>
    </section>
  `,
})
export class PastResumesTabComponent {
  protected readonly store = inject(MyResumeStore);
  private readonly service = inject(MyResumeService);
  private readonly toast = inject(ToastService);
  private readonly apiError = inject(ApiErrorService);

  protected readonly restoring = signal<string | null>(null);
  protected readonly items = computed(() => this.store.past() ?? []);
  protected readonly date = dayDate;

  protected left(item: PastResume): string {
    const days = daysLeft(item.restorableUntil);
    return days <= 1 ? 'Last day to restore' : `${days} days left to restore`;
  }

  protected restore(item: PastResume): void {
    this.restoring.set(item.extractId);
    this.service.restore(item.extractId).subscribe({
      next: () => {
        this.restoring.set(null);
        this.toast.success('Resume restored', `${item.fileName} is your resume again.`);
        this.store.afterRestore();
      },
      error: (error) => {
        this.restoring.set(null);
        this.toast.error('We couldn’t restore this resume', this.apiError.parse(error, { codeMap: RESTORE_ERRORS }).message);
      },
    });
  }
}
