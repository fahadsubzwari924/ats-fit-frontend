import { ChangeDetectionStrategy, Component, computed, inject, output, signal } from '@angular/core';
import {
  AlertComponent,
  ButtonDirective,
  ContextHelpComponent,
  FileDropzoneComponent,
  IconComponent,
  formatFileSize,
} from '@shared/design-system';
import { type TairlyIconName } from '@shared/design-system';
import { ApiErrorService } from '@shared/services/api-error.service';
import { ResumeReplacementErrorCode } from '@core/enums/resume-replacement.enum';
import { MyResumeService } from '../services/my-resume.service';
import { MyResumeStore } from '../my-resume.store';
import { dayDate, restoreUntilFromNow } from '../utils/resume-dates.util';

const MAX_BYTES = 5 * 1024 * 1024;
const RESTORE_DAYS = 7;

const REPLACE_ERRORS: Record<string, string> = {
  [ResumeReplacementErrorCode.REPLACEMENT_QUOTA_EXCEEDED]: 'You’ve used all your replacements for this month.',
  [ResumeReplacementErrorCode.UPGRADE_REQUIRED]: 'Replacing your resume needs the Pro plan.',
  [ResumeReplacementErrorCode.SAME_FILE_AS_ACTIVE]: 'This is the same file you use now. Choose the newer PDF.',
  [ResumeReplacementErrorCode.INVALID_FILE]: 'We can only read PDF files up to 5 MB.',
  [ResumeReplacementErrorCode.RESUME_PROFILE_NOT_READY]: 'We’re still reading your current resume. Try again in a minute.',
  [ResumeReplacementErrorCode.PROFILE_ENRICHMENT_IN_PROGRESS]:
    'We’re still adding your numbers to your current resume. Try again in a minute.',
  [ResumeReplacementErrorCode.STORAGE_UPLOAD_FAILED]: 'The upload didn’t go through. Try again.',
};

/** The aside that replaces the base resume: choose a PDF, see what happens, confirm. */
@Component({
  selector: 'app-replace-panel',
  standalone: true,
  imports: [AlertComponent, ButtonDirective, ContextHelpComponent, FileDropzoneComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './side-panel.scss',
  template: `
    <aside class="tl-card sp" aria-labelledby="rp-title">
      <div class="sp__head">
        <h2 id="rp-title" class="sp__title">Replace this resume</h2>
        <p class="muted">Choose the newer PDF, up to 5 MB. We read it the same way as the first one.</p>
      </div>

      @if (file(); as chosen) {
        <div class="sp__file">
          <span class="sp__fileicon"><app-icon name="file-text" [size]="18" /></span>
          <span class="sp__filemain">
            <span class="sp__filename">{{ chosen.name }}</span>
            <span class="small muted tl-num">{{ size(chosen.size) }}</span>
          </span>
          <button appButton variant="ghost" size="sm" type="button" [disabled]="busy()" (click)="file.set(null)">Change</button>
        </div>
      } @else {
        <app-file-dropzone
          title="Drop your new PDF here"
          [maxBytes]="maxBytes"
          [disabled]="!canReplace()"
          (fileChosen)="choose($event)"
        />
      }

      <div class="sp__steps">
        <p class="small sp__label">What happens next</p>
        @for (step of steps(); track step.title) {
          <div class="sp__step">
            <span class="sp__stepicon"><app-icon [name]="step.icon" [size]="16" /></span>
            <span><strong>{{ step.title }}</strong><br /><span class="small muted">{{ step.text }}</span></span>
          </div>
        }
      </div>

      @if (quota(); as q) {
        <div class="sp__quota">
          <div class="sp__row">
            <span class="small sp__hint">
              {{ q.used }} of {{ q.limit }} {{ q.limit === 1 ? 'replacement' : 'replacements' }} used this month
              <app-context-help term="Replace">
                Your plan includes {{ q.limit }} {{ q.limit === 1 ? 'replacement' : 'replacements' }} each month, renewing
                {{ resets() }}. The resume you replace moves to Past resumes. You can restore it for 7 days, and restoring
                doesn't use a replacement.
              </app-context-help>
            </span>
            <span class="small muted tl-num">{{ left() }} left</span>
          </div>
          <div
            class="tl-progress tl-progress--sm"
            role="progressbar"
            [attr.aria-valuenow]="q.used"
            aria-valuemin="0"
            [attr.aria-valuemax]="q.limit"
            [attr.aria-label]="q.used + ' of ' + q.limit + ' replacements used this month'"
          >
            <div class="tl-progress__track"><div class="tl-progress__bar" [style.width.%]="q.limit ? (q.used / q.limit) * 100 : 0"></div></div>
          </div>
        </div>
      }

      @if (!canReplace()) {
        <app-alert tone="info" title="No replacements left this month">
          You can replace your resume again from {{ resets() }}.
        </app-alert>
      }
      @if (error(); as message) {
        <app-alert tone="danger" title="We couldn’t replace your resume">{{ message }}</app-alert>
      }

      <div class="sp__actions">
        <button appButton variant="ghost" size="lg" type="button" [disabled]="busy()" (click)="cancelled.emit()">Cancel</button>
        <button
          appButton
          variant="primary"
          size="lg"
          type="button"
          [loading]="busy()"
          [disabled]="!file() || !canReplace()"
          (click)="replace()"
        >
          Replace resume
        </button>
      </div>
    </aside>
  `,
})
export class ReplacePanelComponent {
  private readonly store = inject(MyResumeStore);
  private readonly service = inject(MyResumeService);
  private readonly apiError = inject(ApiErrorService);

  readonly cancelled = output<void>();

  protected readonly maxBytes = MAX_BYTES;
  protected readonly size = formatFileSize;
  protected readonly file = signal<File | null>(null);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  /** One key per chosen file, so a double click or retry can't replace twice. */
  private idempotencyKey = crypto.randomUUID();

  protected readonly quota = this.store.quota;
  protected readonly left = computed(() => {
    const q = this.quota();
    return q ? Math.max(0, q.limit - q.used) : 0;
  });
  protected readonly canReplace = computed(() => !this.quota() || this.left() > 0);
  protected readonly resets = computed(() => dayDate(this.quota()?.resetsAt) || 'next month');
  protected readonly steps = computed<{ icon: TairlyIconName; title: string; text: string }[]>(() => [
    { icon: 'refresh-cw', title: 'We read the new file', text: 'About 1 minute. New tailoring waits until it’s ready.' },
    {
      icon: 'archive',
      title: 'This one moves to Past resumes',
      text: `You can restore it for 7 days, until ${dayDate(restoreUntilFromNow(RESTORE_DAYS))}.`,
    },
    {
      icon: 'target',
      title: 'New lines, new questions',
      text: 'We ask about the new file’s lines that could be stronger, one at a time.',
    },
  ]);

  protected choose(file: File): void {
    this.error.set(null);
    this.idempotencyKey = crypto.randomUUID();
    this.file.set(file);
  }

  protected replace(): void {
    const file = this.file();
    if (!file || this.busy()) return;
    this.busy.set(true);
    this.error.set(null);
    this.service.replace(file, this.idempotencyKey).subscribe({
      next: (result) => {
        this.busy.set(false);
        this.store.status.update((s) => (s ? { ...s, quota: result.quota, lastArchivedExtractId: result.archivedExtractId } : s));
        this.store.afterReplace();
      },
      error: (error) => {
        this.busy.set(false);
        this.error.set(this.apiError.parse(error, { codeMap: REPLACE_ERRORS }).message);
      },
    });
  }
}
