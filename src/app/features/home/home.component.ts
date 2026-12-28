import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { timer } from 'rxjs';
import { AppRoutes } from '@core/constants/app-routes.contant';
import { FeatureType } from '@core/enums/feature-type.enum';
import { QuotaState } from '@core/states/quota.state';
import { UserState } from '@core/states/user.state';
import { ApiErrorService } from '@shared/services/api-error.service';
import {
  ButtonDirective,
  ContextHelpComponent,
  IconComponent,
  JobStatus,
  ScoreRingComponent,
  SpinnerComponent,
  StatusPillComponent,
  ToastService,
} from '@shared/design-system';
import { ResumePaperComponent } from '@features/onboarding/components/resume-paper/resume-paper.component';
import { ActiveResume, isReadResume } from '@features/onboarding/models/resume-paper.model';
import { OnboardingService } from '@features/onboarding/services/onboarding.service';
import { MarkAppliedChoice, MarkAppliedComponent } from '@features/jobs/components/mark-applied/mark-applied.component';
import { HOME_JOBS_LIMIT, JOB_DESCRIPTION_MAX, JOB_DESCRIPTION_MIN, RUN_POLL_MS } from '@features/jobs/constants/tailoring.constants';
import { JobListItem, JobListPage } from '@features/jobs/models/job.model';
import { JobStatusService } from '@features/jobs/services/job-status.service';
import { JobsService } from '@features/jobs/services/jobs.service';
import { jobScore, nextStepView } from '@features/jobs/utils/next-step.util';
import { shortDate } from '@features/jobs/utils/relative-time.util';
import { tailoringStageLabel } from '@features/jobs/constants/tailoring.constants';

/**
 * Home: paste a job to start, the jobs that need you first and the base resume.
 * Pasting saves the job and checks the fit (free); the job page then tailors it.
 */
@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    ButtonDirective,
    ContextHelpComponent,
    IconComponent,
    ScoreRingComponent,
    SpinnerComponent,
    StatusPillComponent,
    MarkAppliedComponent,
    ResumePaperComponent,
  ],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeComponent implements OnInit {
  private readonly jobsService = inject(JobsService);
  private readonly jobStatus = inject(JobStatusService);
  private readonly onboardingService = inject(OnboardingService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly apiError = inject(ApiErrorService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly userState = inject(UserState);
  private readonly resumeQuota = inject(QuotaState).quotaFor(FeatureType.RESUME_GENERATION);

  protected readonly jobsRoute = AppRoutes.JOBS;
  protected readonly maxLength = JOB_DESCRIPTION_MAX;

  protected readonly page = signal<JobListPage | null>(null);
  protected readonly jobsFailed = signal(false);
  protected readonly resume = signal<ActiveResume | null>(null);
  protected readonly description = signal('');
  protected readonly saving = signal(false);
  protected readonly descriptionError = signal('');
  protected readonly busyJobId = signal<string | null>(null);

  protected readonly firstName = computed(() => (this.userState.currentUser()?.fullName ?? '').trim().split(/\s+/)[0] ?? '');
  protected readonly jobs = computed(() => this.page()?.items ?? []);
  protected readonly isNew = computed(() => this.page()?.total === 0);
  protected readonly greeting = computed(() => {
    const name = this.firstName();
    if (this.isNew()) return name ? `Welcome to Tairly, ${name}` : 'Welcome to Tairly';
    return name ? `Welcome back, ${name}` : 'Welcome back';
  });
  protected readonly subline = computed(() => {
    const page = this.page();
    if (!page || page.total === 0) return 'Your resume is ready. Paste a job and we’ll tailor it in about a minute.';
    const running = page.items.find((job) => job.activeRun);
    const needs = page.stats.needsYouCount;
    const parts: string[] = [];
    if (running) parts.push(`${running.companyName || running.jobPosition} is tailoring now.`);
    if (needs) parts.push(`${needs} ${needs === 1 ? 'job needs' : 'jobs need'} you.`);
    return parts.join(' ') || 'Paste a job to tailor your resume for it.';
  });
  protected readonly quotaLine = computed(() => {
    const quota = this.resumeQuota();
    if (!quota) return 'Uses 1 credit';
    const left = `${quota.remaining} of ${quota.allowed} tailored ${quota.allowed === 1 ? 'resume' : 'resumes'} left`;
    const reset = new Date(quota.resetDate);
    return Number.isNaN(reset.getTime()) ? `Uses 1 credit · ${left}` : `Uses 1 credit · ${left} · resets ${shortDate(reset.toISOString())}`;
  });
  protected readonly paper = computed(() => {
    const resume = this.resume();
    return isReadResume(resume) ? resume : null;
  });

  ngOnInit(): void {
    this.loadJobs();
    this.onboardingService
      .getActiveResume()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (resume) => this.resume.set(resume), error: () => this.resume.set(null) });
  }

  protected score(job: JobListItem) {
    return jobScore(job);
  }

  protected step(job: JobListItem) {
    return nextStepView(job);
  }

  protected stageLabel(job: JobListItem): string {
    return tailoringStageLabel(job.activeRun?.stage);
  }

  protected onDescriptionKey(event: KeyboardEvent): void {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      this.addJob();
    }
  }

  protected addJob(): void {
    const jobDescription = this.description().trim();
    if (jobDescription.length < JOB_DESCRIPTION_MIN) {
      this.descriptionError.set('Paste the full job post. It needs at least 20 characters.');
      return;
    }
    this.descriptionError.set('');
    this.saving.set(true);
    this.jobsService
      .create({ jobDescription })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => void this.router.navigate([AppRoutes.JOBS, result.job.id]),
        error: (error) => {
          this.saving.set(false);
          this.toast.error('We couldn’t save this job', this.apiError.parse(error).message);
        },
      });
  }

  protected openJob(job: JobListItem, tab?: string): void {
    void this.router.navigate([AppRoutes.JOBS, job.id], tab ? { queryParams: { tab } } : {});
  }

  protected changeStatus(job: JobListItem, status: JobStatus, choice?: MarkAppliedChoice): void {
    this.busyJobId.set(job.id);
    this.jobStatus
      .change(job.id, status, choice ?? {}, () => this.loadJobs())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.busyJobId.set(null);
          this.loadJobs();
        },
        error: (error) => {
          this.busyJobId.set(null);
          this.toast.error('We couldn’t change the status', this.apiError.parse(error).message);
        },
      });
  }

  private loadJobs(): void {
    this.jobsService
      .list({ sort: 'next_step', limit: HOME_JOBS_LIMIT })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (page) => {
          this.jobsFailed.set(false);
          this.page.set(page);
          if (page.items.some((job) => job.activeRun)) {
            timer(RUN_POLL_MS * 2)
              .pipe(takeUntilDestroyed(this.destroyRef))
              .subscribe(() => this.loadJobs());
          }
        },
        error: () => this.jobsFailed.set(true),
      });
  }
}
