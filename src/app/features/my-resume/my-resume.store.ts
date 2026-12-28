import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, Subscription, exhaustMap, forkJoin, timer } from 'rxjs';
import { ToastService } from '@shared/design-system';
import { ApiErrorService } from '@shared/services/api-error.service';
import { OnboardingService } from '@features/onboarding/services/onboarding.service';
import { ActiveResume, ResumePaper, isReadResume } from '@features/onboarding/models/resume-paper.model';
import { OnboardingQuestion } from '@features/onboarding/models/onboarding-question.model';
import { MyResumeService } from './services/my-resume.service';
import { MyResumeTab, PastResume, ResumeDownloadLink, ResumeReplacementStatus } from './models/my-resume.model';

const READ_POLL_MS = 2500;

/** State of the My resume page, provided by the page. */
@Injectable()
export class MyResumeStore {
  private readonly onboarding = inject(OnboardingService);
  private readonly service = inject(MyResumeService);
  private readonly toast = inject(ToastService);
  private readonly apiError = inject(ApiErrorService);
  private readonly destroyRef = inject(DestroyRef);
  private pollSub: Subscription | null = null;

  readonly resume = signal<ActiveResume | null>(null);
  readonly loadError = signal<string | null>(null);
  readonly status = signal<ResumeReplacementStatus | null>(null);
  readonly questions = signal<OnboardingQuestion[]>([]);
  readonly past = signal<PastResume[] | null>(null);
  readonly tab = signal<MyResumeTab>('resume');
  /** The replace panel is open. */
  readonly replacing = signal(false);
  /** A new file was read: show "Check what we found" until the user says it looks right. */
  readonly checkFound = signal(false);
  readonly downloading = signal<string | null>(null);

  readonly paper = computed<ResumePaper | null>(() => {
    const resume = this.resume();
    return isReadResume(resume) ? resume : null;
  });
  readonly isReading = computed(() => {
    const stage = this.resume()?.stage;
    return !!stage && stage !== 'done' && stage !== 'failed';
  });
  readonly readFailed = computed(() => this.resume()?.stage === 'failed');
  readonly counts = computed(() => {
    const q = this.questions();
    const answered = q.filter((x) => x.isAnswered).length;
    return { total: q.length, answered, open: q.length - answered };
  });
  /** "Answer 3 quick questions": one question for each line that could be stronger. */
  readonly answerLabel = computed(() => {
    const open = this.counts().open;
    return `Answer ${open} quick ${open === 1 ? 'question' : 'questions'}`;
  });
  readonly quota = computed(() => this.status()?.quota ?? null);
  readonly lastArchived = computed(() => {
    const id = this.status()?.lastArchivedExtractId;
    return id ? (this.past() ?? []).find((p) => p.extractId === id) ?? null : null;
  });

  load(): void {
    this.loadError.set(null);
    forkJoin({ resume: this.onboarding.getActiveResume(), status: this.service.replacementStatus() })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ resume, status }) => {
          this.resume.set(resume);
          this.status.set(status);
          if (this.isReading()) this.pollReading();
        },
        error: (error) => this.loadError.set(this.apiError.parse(error).message),
      });
    this.loadQuestions();
    this.loadPast();
  }

  loadQuestions(): void {
    this.onboarding
      .getQuestions()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (questions) => this.questions.set([...questions].sort((a, b) => a.orderIndex - b.orderIndex)),
        error: () => this.questions.set([]),
      });
  }

  loadPast(): void {
    this.service
      .pastResumes()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (items) => this.past.set(items), error: () => this.past.set([]) });
  }

  refreshStatus(): void {
    this.service
      .replacementStatus()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (status) => this.status.set(status), error: () => undefined });
  }

  refreshResume(): void {
    this.onboarding
      .getActiveResume()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (resume) => this.resume.set(resume), error: () => undefined });
  }

  setQuestion(updated: OnboardingQuestion): void {
    this.questions.update((list) => list.map((q) => (q.id === updated.id ? updated : q)));
  }

  /** After a replace: follow the new file until it is read. */
  afterReplace(): void {
    this.replacing.set(false);
    this.tab.set('resume');
    this.questions.set([]);
    this.refreshStatus();
    this.loadPast();
    this.pollReading();
  }

  /** After a restore the two files swap: reload everything. */
  afterRestore(): void {
    this.checkFound.set(false);
    this.tab.set('resume');
    this.load();
  }

  downloadActive(): void {
    this.download('active', this.service.activeDownload());
  }

  downloadPast(item: PastResume): void {
    this.download(item.extractId, this.service.pastDownload(item.extractId));
  }

  private download(key: string, link$: Observable<ResumeDownloadLink>): void {
    this.downloading.set(key);
    link$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (link) => {
        this.downloading.set(null);
        // The link is presigned and short-lived; open it straight away.
        const anchor = document.createElement('a');
        anchor.href = link.url;
        anchor.download = link.fileName;
        anchor.rel = 'noopener';
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
      },
      error: (error) => {
        this.downloading.set(null);
        this.toast.error('We couldn’t download your resume', this.apiError.parse(error).message);
      },
    });
  }

  private pollReading(): void {
    if (this.pollSub) return;
    this.pollSub = timer(READ_POLL_MS, READ_POLL_MS)
      .pipe(
        exhaustMap(() => this.onboarding.getActiveResume()),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (resume) => {
          this.resume.set(resume);
          if (resume.stage === 'done' || resume.stage === 'failed') {
            this.stopPolling();
            if (resume.stage === 'done') {
              this.checkFound.set(true);
              this.loadQuestions();
            }
            this.refreshStatus();
          }
        },
        error: () => this.stopPolling(),
      });
  }

  private stopPolling(): void {
    this.pollSub?.unsubscribe();
    this.pollSub = null;
  }
}
