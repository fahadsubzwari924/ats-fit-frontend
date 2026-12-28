import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Subscription, exhaustMap, timer } from 'rxjs';
import { FeatureType } from '@core/enums/feature-type.enum';
import { QuotaState } from '@core/states/quota.state';
import { ButtonDirective, IconComponent, SpinnerComponent, ToastService } from '@shared/design-system';
import { ApiErrorService } from '@shared/services/api-error.service';
import { BlobDownloadService } from '@shared/services/blob-download.service';
import { TrustBadgeComponent } from '../../../components/trust-badge/trust-badge.component';
import { LETTER_POLL_MS } from '../../../constants/tailoring.constants';
import { CoverLetterContent, CoverLetterView } from '../../../models/tailoring.model';
import { TailoringService } from '../../../services/tailoring.service';
import { JobPageStore } from '../job-page.store';

type LetterState = 'loading' | 'none' | 'writing' | 'failed' | 'ready';
type ReadyLetter = Extract<CoverLetterView, { status: 'ready' }>;

/** Cover letter: written from the tailored resume, shown as paper, editable, with a numbers check. */
@Component({
  selector: 'app-job-letter-tab',
  standalone: true,
  imports: [FormsModule, ButtonDirective, IconComponent, SpinnerComponent, TrustBadgeComponent],
  templateUrl: './letter-tab.component.html',
  styleUrls: ['./tabs.scss', './letter-tab.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LetterTabComponent implements OnInit {
  protected readonly store = inject(JobPageStore);
  private readonly tailoringService = inject(TailoringService);
  private readonly quotaState = inject(QuotaState);
  private readonly toast = inject(ToastService);
  private readonly apiError = inject(ApiErrorService);
  private readonly blobDownload = inject(BlobDownloadService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly letterQuota = this.quotaState.quotaFor(FeatureType.COVER_LETTER);
  private pollSub: Subscription | null = null;

  protected readonly state = signal<LetterState>('loading');
  protected readonly letter = signal<ReadyLetter | null>(null);
  protected readonly editing = signal(false);
  protected readonly draft = signal<CoverLetterContent | null>(null);
  protected readonly busy = signal(false);
  protected readonly downloading = signal(false);

  protected readonly quotaLine = computed(() => {
    const quota = this.letterQuota();
    return quota ? `Uses 1 cover letter credit · ${quota.remaining} of ${quota.allowed} left` : 'Uses 1 cover letter credit';
  });
  protected readonly outOfLetters = computed(() => this.letterQuota()?.remaining === 0);
  protected readonly unverified = computed(() => this.letter()?.checks.numbersNotInResume ?? []);
  protected readonly verified = computed(() => (this.letter()?.checks.numbersFound ?? []).filter((n) => n.inResume));

  ngOnInit(): void {
    const generationId = this.store.generationId();
    if (!generationId) {
      this.state.set('none');
      return;
    }
    this.tailoringService
      .coverLetter(generationId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (view) => this.apply(view),
        error: () => this.state.set('none'),
      });
  }

  protected write(): void {
    const generationId = this.store.generationId();
    if (!generationId) return;
    this.busy.set(true);
    this.tailoringService
      .writeCoverLetter(generationId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (view) => {
          this.busy.set(false);
          this.apply(view);
        },
        error: (error) => {
          this.busy.set(false);
          this.toast.error('We couldn’t write the letter', this.apiError.parse(error).message);
        },
      });
  }

  protected startEdit(): void {
    const letter = this.letter();
    if (!letter) return;
    this.draft.set({ ...letter.coverLetter, body: [...letter.coverLetter.body] });
    this.editing.set(true);
  }

  protected setField(field: Exclude<keyof CoverLetterContent, 'body'>, value: string): void {
    this.draft.update((d) => (d ? { ...d, [field]: value } : d));
  }

  protected setBody(index: number, value: string): void {
    this.draft.update((d) => (d ? { ...d, body: d.body.map((p, i) => (i === index ? value : p)) } : d));
  }

  protected save(): void {
    const letter = this.letter();
    const draft = this.draft();
    if (!letter || !draft) return;
    if (draft.body.some((p) => !p.trim()) || !draft.opening.trim()) {
      this.toast.error('A paragraph is empty', 'Write something in each paragraph, or keep the original.');
      return;
    }
    this.busy.set(true);
    this.tailoringService
      .saveCoverLetter(letter.generationId, letter.version, draft)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (view) => {
          this.busy.set(false);
          this.editing.set(false);
          this.apply(view);
          this.toast.success('Letter saved');
        },
        error: (error) => {
          this.busy.set(false);
          if (error?.status === 409) {
            this.toast.error('This letter changed in another tab', 'We loaded the latest version.');
            this.editing.set(false);
            this.ngOnInit();
          } else {
            this.toast.error('We couldn’t save the letter', this.apiError.parse(error).message);
          }
        },
      });
  }

  protected copy(): void {
    const letter = this.letter()?.coverLetter;
    if (!letter) return;
    const text = [letter.greeting, letter.opening, ...letter.body, letter.closing, `${letter.signoff}\n${letter.candidateName}`].filter(Boolean).join('\n\n');
    void navigator.clipboard?.writeText(text).then(
      () => this.toast.success('Letter copied'),
      () => this.toast.error('We couldn’t copy the letter'),
    );
  }

  protected download(): void {
    const letter = this.letter();
    if (!letter) return;
    this.downloading.set(true);
    this.tailoringService
      .downloadCoverLetter(letter.generationId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (file) => {
          this.downloading.set(false);
          this.blobDownload.download(file.blob, file.filename || this.store.fileName('cover-letter'));
        },
        error: (error) => {
          this.downloading.set(false);
          this.toast.error('We couldn’t download the letter', this.apiError.parse(error).message);
        },
      });
  }

  private apply(view: CoverLetterView): void {
    if (view.status === 'ready') {
      const wasWriting = this.state() === 'writing';
      this.stopPolling();
      this.letter.set(view);
      this.state.set('ready');
      if (wasWriting) {
        this.quotaState.notifyFeatureConsumed(FeatureType.COVER_LETTER);
        this.store.refreshSummary().subscribe();
      }
    } else if (view.status === 'writing') {
      this.state.set('writing');
      this.poll(view.generationId);
    } else {
      this.stopPolling();
      this.state.set('failed');
    }
  }

  private poll(generationId: string): void {
    if (this.pollSub) return;
    this.pollSub = timer(LETTER_POLL_MS, LETTER_POLL_MS)
      .pipe(
        exhaustMap(() => this.tailoringService.coverLetter(generationId)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (view) => this.apply(view),
        error: () => {
          this.stopPolling();
          this.state.set('failed');
        },
      });
  }

  private stopPolling(): void {
    this.pollSub?.unsubscribe();
    this.pollSub = null;
  }
}
