import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { catchError, EMPTY, finalize, Observable, of, Subscription, switchMap, timer } from 'rxjs';
import { AppRoutes } from '@core/constants/app-routes.contant';
import { OnboardingStep } from '@core/models/user/onboarding-step.type';
import { UserState } from '@core/states/user.state';
import { ApiErrorService } from '@shared/services/api-error.service';
import {
  AlertComponent,
  ButtonDirective,
  FileDropzoneStatus,
  IconComponent,
  SpinnerComponent,
  StepperComponent,
  StepperStep,
} from '@shared/design-system';
import { OnboardingService } from './services/onboarding.service';
import { ActiveResume, isReadResume, ResumePaper } from './models/resume-paper.model';
import { OnboardingAnswer, OnboardingQuestion } from './models/onboarding-question.model';
import {
  ONBOARDING_QUESTION_LIMIT,
  RESUME_POLL_INTERVAL_MS,
  RESUME_POLL_MAX_ATTEMPTS,
  SETUP_STEP_LABELS,
} from './constants/onboarding.constants';
import { ResumePaperComponent, ResumePaperMode } from './components/resume-paper/resume-paper.component';
import { UploadPanelComponent } from './components/upload-panel/upload-panel.component';
import { ReadingPanelComponent } from './components/reading-panel/reading-panel.component';
import { ReviewPanelComponent } from './components/review-panel/review-panel.component';
import { NumbersPanelComponent } from './components/numbers-panel/numbers-panel.component';
import { ReadyPanelComponent } from './components/ready-panel/ready-panel.component';

/** The screens this page shows; `loading` and `unavailable` sit around the saved steps. */
type OnboardingView = Exclude<OnboardingStep, 'done'> | 'loading' | 'unavailable';

/**
 * Setup after sign up: add the resume, watch it being read, confirm it, add a
 * few numbers, then Ready. The resume stays centre stage; the task panel on
 * the right holds the one thing to do. The step is saved on the server, so a
 * user who leaves comes back to the same screen.
 */
@Component({
  selector: 'app-onboarding',
  standalone: true,
  imports: [
    AlertComponent,
    ButtonDirective,
    IconComponent,
    SpinnerComponent,
    StepperComponent,
    ResumePaperComponent,
    UploadPanelComponent,
    ReadingPanelComponent,
    ReviewPanelComponent,
    NumbersPanelComponent,
    ReadyPanelComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './onboarding.component.html',
  styleUrl: './onboarding.component.scss',
})
export class OnboardingComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly userState = inject(UserState);
  private readonly onboardingService = inject(OnboardingService);
  private readonly apiErrorService = inject(ApiErrorService);

  protected readonly view = signal<OnboardingView>('loading');
  protected readonly resume = signal<ActiveResume | null>(null);
  protected readonly busy = signal(false);

  // Upload
  protected readonly uploadStatus = signal<FileDropzoneStatus>('idle');
  protected readonly uploadFile = signal<File | null>(null);
  protected readonly uploadError = signal<string | null>(null);

  // Reading
  protected readonly readingSlow = signal(false);

  // Numbers
  protected readonly questions = signal<OnboardingQuestion[]>([]);
  protected readonly openQuestionTotal = signal(0);
  protected readonly answers = signal<Record<string, string>>({});
  protected readonly saveError = signal<string | null>(null);

  private poll: Subscription | null = null;

  protected readonly readResume = computed<ResumePaper | null>(() => {
    const resume = this.resume();
    return isReadResume(resume) ? resume : null;
  });

  protected readonly paperMode = computed<ResumePaperMode>(() => {
    switch (this.view()) {
      case 'reading':
        return 'reading';
      case 'review':
        return 'found';
      case 'numbers':
        return 'numbers';
      case 'ready':
        return 'ready';
      default:
        return this.uploadStatus() === 'uploading' ? 'reading' : 'empty';
    }
  });

  protected readonly focus = computed(
    () => new Map(this.questions().map((question, i) => [question.id, i + 1] as const)),
  );

  protected readonly caption = computed(() => {
    switch (this.paperMode()) {
      case 'empty':
        return { title: 'Your resume page', note: 'Empty until you add a file' };
      case 'reading':
        return { title: 'Your resume page', note: 'Fills in once we have read it' };
      case 'found':
        return { title: 'Your resume, as we read it', note: 'Numbered lines could be stronger with a number' };
      case 'numbers':
        return { title: 'Your resume, live', note: 'Highlighted lines get your answers' };
      default: {
        const improved = this.readResume()?.questions.withAnswer ?? 0;
        return improved
          ? { title: `${improved} ${improved === 1 ? 'line now carries' : 'lines now carry'} your numbers`, note: 'From your answers' }
          : { title: 'Your base resume', note: 'Tairly starts every tailored resume from this' };
      }
    }
  });

  protected readonly setupSteps = computed<StepperStep[]>(() => {
    const view = this.view();
    const current = view === 'numbers' ? 2 : view === 'ready' ? 3 : 1;
    return SETUP_STEP_LABELS.map((label, i) => ({
      label,
      status: i < current ? 'complete' : i === current ? 'current' : 'upcoming',
    }));
  });

  /** Phones have no room for the stepper: the same fact as one line. */
  protected readonly phoneStep = computed(() => {
    const steps = this.setupSteps();
    const current = steps.findIndex((step) => step.status === 'current');
    return `Step ${current + 1} of ${steps.length} · ${steps[current]?.label ?? ''}`;
  });

  protected readonly timeNote = computed(() => {
    switch (this.view()) {
      case 'upload':
        return 'About 1 minute';
      case 'numbers':
        return 'About 2 minutes';
      default:
        return '';
    }
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stopPolling());
  }

  ngOnInit(): void {
    this.load();
  }

  /** Opens the saved step, checked against the resume the server has. */
  protected load(): void {
    const saved = this.userState.onboardingStep();
    if (saved === 'done') {
      void this.router.navigateByUrl(AppRoutes.DASHBOARD);
      return;
    }
    this.view.set('loading');
    this.fetchResume().subscribe({
      next: (resume) => {
        this.resume.set(resume);
        if (!resume) this.show('upload');
        else if (saved === 'numbers') this.openNumbers();
        else if (saved === 'ready') this.show('ready');
        else if (resume.stage === 'done') this.show('review');
        else this.startReading();
      },
      error: () => this.view.set('unavailable'),
    });
  }

  // ---- Upload ----

  protected onFileChosen(file: File): void {
    this.uploadFile.set(file);
    this.uploadError.set(null);
    this.uploadStatus.set('uploading');
    this.onboardingService.uploadResume(file, crypto.randomUUID()).subscribe({
      next: () => {
        this.uploadStatus.set('idle');
        this.resume.set(null);
        this.saveStep('reading');
        this.startReading();
      },
      error: (err) => {
        this.uploadStatus.set('error');
        this.uploadError.set(
          this.apiErrorService.parse(err, { defaultMessage: 'The upload failed. Check your connection and try again.' })
            .message,
        );
      },
    });
  }

  protected changeFile(): void {
    this.stopPolling();
    this.uploadFile.set(null);
    this.uploadStatus.set('idle');
    this.saveStep('upload');
    this.show('upload');
  }

  // ---- Reading ----

  protected retryRead(): void {
    const extractId = this.resume()?.file.extractId;
    if (!extractId || this.busy()) return;
    this.busy.set(true);
    this.onboardingService
      .retryRead(extractId)
      .pipe(finalize(() => this.busy.set(false)))
      .subscribe({
        next: () => this.startReading(),
        error: (err) => {
          // Out of retries or the file is gone: a new file is the way forward.
          this.uploadError.set(this.apiErrorService.parse(err, { defaultMessage: "We couldn't try again." }).message);
          this.changeFile();
        },
      });
  }

  protected startReading(): void {
    this.show('reading');
    this.readingSlow.set(false);
    this.stopPolling();
    let attempts = 0;
    this.poll = timer(0, RESUME_POLL_INTERVAL_MS)
      .pipe(switchMap(() => this.fetchResume().pipe(catchError(() => of(this.resume())))))
      .subscribe((resume) => {
        attempts += 1;
        if (resume) this.resume.set(resume);
        if (resume?.stage === 'done') {
          this.stopPolling();
          this.saveStep('review');
          this.show('review');
        } else if (resume?.stage === 'failed') {
          this.stopPolling();
        } else if (attempts >= RESUME_POLL_MAX_ATTEMPTS) {
          this.stopPolling();
          this.readingSlow.set(true);
        }
      });
  }

  // ---- Review → Numbers ----

  protected confirmResume(): void {
    if (this.busy()) return;
    this.busy.set(true);
    this.onboardingService
      .moveToStep('numbers')
      .pipe(finalize(() => this.busy.set(false)))
      .subscribe({
        next: (user) => {
          this.userState.setUser(user);
          this.openNumbers();
        },
        error: () => this.view.set('unavailable'),
      });
  }

  private openNumbers(): void {
    this.view.set('loading');
    this.onboardingService.getQuestions().subscribe({
      next: (all) => {
        const open = all
          .filter((question) => !question.isAnswered && !question.isSkipped)
          .sort((a, b) => a.orderIndex - b.orderIndex);
        if (!open.length) {
          this.goToReady();
          return;
        }
        this.openQuestionTotal.set(open.length);
        this.questions.set(open.slice(0, ONBOARDING_QUESTION_LIMIT));
        this.answers.set({});
        this.show('numbers');
      },
      // Questions are optional: never block setup on them.
      error: () => this.goToReady(),
    });
  }

  protected onAnswer(change: { id: string; value: string }): void {
    this.answers.update((answers) => ({ ...answers, [change.id]: change.value }));
  }

  protected saveAnswers(): void {
    if (this.busy()) return;
    const answers: OnboardingAnswer[] = this.questions()
      .map((question) => ({ questionId: question.id, response: (this.answers()[question.id] ?? '').trim() }))
      .filter((answer) => answer.response);
    if (!answers.length) {
      this.goToReady();
      return;
    }
    this.saveError.set(null);
    this.busy.set(true);
    this.onboardingService
      .saveAnswers(answers, true)
      .pipe(finalize(() => this.busy.set(false)))
      .subscribe({
        next: () => this.goToReady(),
        error: (err) =>
          this.saveError.set(
            this.apiErrorService.parse(err, { defaultMessage: 'Check your connection and try again.' }).message,
          ),
      });
  }

  /** Skipping leaves every question on the to-do list on Home. */
  protected goToReady(): void {
    this.saveStep('ready');
    this.view.set('loading');
    this.fetchResume().subscribe({
      next: (resume) => {
        this.resume.set(resume);
        this.show('ready');
        this.watchRewrite();
      },
      error: () => this.show('ready'),
    });
  }

  // ---- Ready ----

  protected finish(): void {
    if (this.busy()) return;
    this.busy.set(true);
    this.onboardingService
      .moveToStep('done')
      .pipe(
        catchError(() => {
          // The server keeps the step; let the user in now rather than trap them here.
          this.userState.markOnboardingComplete();
          return EMPTY;
        }),
        finalize(() => {
          this.busy.set(false);
          void this.router.navigateByUrl(AppRoutes.DASHBOARD);
        }),
      )
      .subscribe((user) => this.userState.setUser(user));
  }

  /** Keeps the Ready paper current while the answered lines are rewritten. */
  private watchRewrite(): void {
    this.stopPolling();
    let attempts = 0;
    this.poll = timer(RESUME_POLL_INTERVAL_MS, RESUME_POLL_INTERVAL_MS)
      .pipe(switchMap(() => this.fetchResume().pipe(catchError(() => of(null)))))
      .subscribe((resume) => {
        attempts += 1;
        if (isReadResume(resume)) this.resume.set(resume);
        const status = this.readResume()?.enrichment.status;
        if ((status !== 'queued' && status !== 'processing') || attempts >= RESUME_POLL_MAX_ATTEMPTS) {
          this.stopPolling();
        }
      });
  }

  // ---- Helpers ----

  private show(view: OnboardingView): void {
    this.view.set(view);
    if (view !== 'reading' && view !== 'ready') this.stopPolling();
  }

  /** The active resume, or null when none is uploaded yet (404). */
  private fetchResume(): Observable<ActiveResume | null> {
    return this.onboardingService.getActiveResume().pipe(
      catchError((err: unknown) =>
        err instanceof HttpErrorResponse && err.status === 404 ? of(null) : (() => { throw err; })(),
      ),
    );
  }

  /** Saves where the user is. A failed save only means they resume a step earlier. */
  private saveStep(step: OnboardingStep): void {
    this.onboardingService
      .moveToStep(step)
      .pipe(catchError(() => EMPTY))
      .subscribe((user) => this.userState.setUser(user));
  }

  private stopPolling(): void {
    this.poll?.unsubscribe();
    this.poll = null;
  }
}
