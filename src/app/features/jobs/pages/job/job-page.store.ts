import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, Subscription, exhaustMap, forkJoin, tap, timer } from 'rxjs';
import { FeatureType } from '@core/enums/feature-type.enum';
import { QuotaState } from '@core/states/quota.state';
import { ToastService } from '@shared/design-system';
import { ApiErrorService } from '@shared/services/api-error.service';
import { BlobDownloadService } from '@shared/services/blob-download.service';
import { RUN_POLL_MS } from '../../constants/tailoring.constants';
import { JobDetailsPatch, JobListItem, JobRecord } from '../../models/job.model';
import { GenerationDetail, ResumeTemplate, RunJobSnapshot } from '../../models/tailoring.model';
import { JobsService } from '../../services/jobs.service';
import { LowFitWarning, TailoringService } from '../../services/tailoring.service';

export type JobTab = 'overview' | 'resume' | 'letter' | 'application' | 'notes';
export const JOB_TABS: readonly JobTab[] = ['overview', 'resume', 'letter', 'application', 'notes'];

/** Everything one job page shows, shared by its header and tabs. Provided by the page. */
@Injectable()
export class JobPageStore {
  private readonly jobsService = inject(JobsService);
  private readonly tailoringService = inject(TailoringService);
  private readonly quotaState = inject(QuotaState);
  private readonly toast = inject(ToastService);
  private readonly apiError = inject(ApiErrorService);
  private readonly blobDownload = inject(BlobDownloadService);
  private readonly destroyRef = inject(DestroyRef);
  private pollSub: Subscription | null = null;

  readonly jobId = signal('');
  readonly summary = signal<JobListItem | null>(null);
  readonly record = signal<JobRecord | null>(null);
  readonly loadError = signal<'not_found' | 'failed' | null>(null);
  readonly templates = signal<ResumeTemplate[]>([]);
  readonly templateId = signal<string>('');
  readonly runJob = signal<RunJobSnapshot | null>(null);
  readonly runStartedAt = signal<number | null>(null);
  readonly starting = signal(false);
  readonly lowFit = signal<LowFitWarning | null>(null);
  readonly generation = signal<GenerationDetail | null>(null);
  readonly generationLoading = signal(false);
  readonly downloading = signal(false);
  readonly tab = signal<JobTab>('overview');

  readonly generationId = computed(() => this.summary()?.latestGeneration?.id ?? null);
  readonly isTailoring = computed(() => {
    const run = this.runJob();
    if (run) return run.state !== 'completed' && run.state !== 'failed' && run.state !== 'cancelled';
    return !!this.summary()?.activeRun;
  });
  readonly runFailed = computed(() => this.runJob()?.state === 'failed');

  load(jobId: string): void {
    this.jobId.set(jobId);
    this.summary.set(null);
    this.record.set(null);
    this.generation.set(null);
    this.runJob.set(null);
    this.loadError.set(null);
    forkJoin([this.jobsService.getSummary(jobId), this.jobsService.getRecord(jobId)])
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ([summary, record]) => {
          this.summary.set(summary);
          this.record.set(record);
          this.afterSummary(summary);
        },
        error: (error) => this.loadError.set(error?.status === 404 ? 'not_found' : 'failed'),
      });
    if (!this.templates().length) {
      this.tailoringService
        .templates()
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (templates) => {
            this.templates.set(templates);
            if (!this.templateId() && templates.length) this.templateId.set(templates[0].id);
          },
          error: () => this.templates.set([]),
        });
    }
  }

  refreshSummary(): Observable<JobListItem> {
    return this.jobsService.getSummary(this.jobId()).pipe(
      tap((summary) => {
        this.summary.set(summary);
        this.afterSummary(summary);
      }),
    );
  }

  refreshRecord(): void {
    this.jobsService
      .getRecord(this.jobId())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (record) => this.record.set(record) });
  }

  setRecord(record: JobRecord): void {
    this.record.set(record);
  }

  saveDetails(patch: JobDetailsPatch): Observable<JobRecord> {
    return this.jobsService.update(this.jobId(), patch).pipe(
      tap((record) => {
        this.record.set(record);
        const summary = this.summary();
        if (summary) this.summary.set({ ...summary, jobPosition: record.jobPosition, companyName: record.companyName, jobUrl: record.jobUrl || null });
      }),
    );
  }

  /** Starts tailoring; a low fit waits for `confirmLowFit`. */
  tailor(acknowledgeLowFit = false): void {
    const templateId = this.templateId();
    if (!templateId) {
      this.toast.error('Pick a template first');
      return;
    }
    this.starting.set(true);
    this.tailoringService
      .startRun([this.jobId()], templateId, acknowledgeLowFit)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (outcome) => {
          this.starting.set(false);
          if (outcome.kind === 'low_fit') {
            this.lowFit.set(outcome.warning);
            return;
          }
          this.lowFit.set(null);
          this.tab.set('resume');
          this.runStartedAt.set(Date.now());
          this.pollRun(outcome.run.runId, outcome.run.jobs[0]?.id);
        },
        error: (error) => {
          this.starting.set(false);
          this.toast.error('We couldn’t start tailoring', this.apiError.parse(error).message);
        },
      });
  }

  retryRun(): void {
    const run = this.runJob() ?? null;
    const active = this.summary()?.activeRun;
    const runId = active?.runId;
    const jobId = run?.id ?? active?.batchJobId;
    if (!runId || !jobId) {
      this.tailor(true);
      return;
    }
    this.tailoringService
      .retryRunJob(runId, jobId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.runStartedAt.set(Date.now());
          this.pollRun(runId, jobId);
        },
        error: () => this.tailor(true),
      });
  }

  loadGeneration(force = false): void {
    const id = this.generationId();
    if (!id || (!force && this.generation()?.id === id)) return;
    this.generationLoading.set(true);
    this.tailoringService
      .generation(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (detail) => {
          this.generationLoading.set(false);
          this.generation.set(detail);
        },
        error: () => this.generationLoading.set(false),
      });
  }

  setGeneration(detail: GenerationDetail): void {
    this.generation.set(detail);
  }

  downloadResume(): void {
    const id = this.generationId();
    if (!id) return;
    this.downloading.set(true);
    this.tailoringService
      .download(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (file) => {
          this.downloading.set(false);
          this.blobDownload.download(file.blob, file.filename || this.fileName('resume'));
          this.refreshSummary().subscribe();
        },
        error: (error) => {
          this.downloading.set(false);
          this.toast.error('We couldn’t download your resume', this.apiError.parse(error).message);
        },
      });
  }

  fileName(kind: 'resume' | 'cover-letter'): string {
    const summary = this.summary();
    const slug = [summary?.companyName, summary?.jobPosition, kind]
      .filter(Boolean)
      .join('-')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    return `${slug || kind}.pdf`;
  }

  private afterSummary(summary: JobListItem): void {
    const latestTemplate = summary.latestGeneration?.templateId;
    if (latestTemplate) this.templateId.set(latestTemplate);
    const active = summary.activeRun;
    if (active && !this.pollSub) this.pollRun(active.runId, active.batchJobId);
  }

  private pollRun(runId: string, runJobId: string | undefined): void {
    this.pollSub?.unsubscribe();
    this.pollSub = timer(0, RUN_POLL_MS)
      .pipe(
        exhaustMap(() => this.tailoringService.run(runId)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (snapshot) => {
          const job = snapshot.jobs.find((j) => j.id === runJobId || j.jobApplicationId === this.jobId()) ?? snapshot.jobs[0] ?? null;
          this.runJob.set(job);
          if (!job) return;
          if (job.state === 'completed') {
            this.stopPolling();
            this.quotaState.notifyFeatureConsumed(FeatureType.RESUME_GENERATION);
            this.refreshSummary().subscribe(() => this.loadGeneration(true));
          } else if (job.state === 'failed' || job.state === 'cancelled') {
            this.stopPolling();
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
