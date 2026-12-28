import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Subject, debounceTime, distinctUntilChanged, switchMap, tap, timer } from 'rxjs';
import { AppRoutes } from '@core/constants/app-routes.contant';
import {
  ButtonDirective,
  CompanyAvatarComponent,
  ContextHelpComponent,
  IconComponent,
  JOB_STAGES,
  JobStage,
  JobStatus,
  MenuComponent,
  MenuEntry,
  MenuTriggerDirective,
  ScoreRingComponent,
  SpinnerComponent,
  StatusPillComponent,
  ToastService,
  jobStatusInfo,
} from '@shared/design-system';
import { ApiErrorService } from '@shared/services/api-error.service';
import { MarkAppliedChoice, MarkAppliedComponent } from '../../components/mark-applied/mark-applied.component';
import { TrackJobDialogComponent } from '../../components/track-job-dialog/track-job-dialog.component';
import { JOBS_PAGE_SIZE, RUN_POLL_MS } from '../../constants/tailoring.constants';
import { JobListItem, JobListPage, JobListQuery, JobRecord } from '../../models/job.model';
import { JobStatusService } from '../../services/job-status.service';
import { JobsService } from '../../services/jobs.service';
import { jobScore, nextStepView } from '../../utils/next-step.util';
import { timeAgo } from '../../utils/relative-time.util';

type StageTab = 'all' | JobStage;

const ROW_MENU: readonly MenuEntry[] = [
  { id: 'open', label: 'Open job', icon: 'arrow-right' },
  { id: 'copy', label: 'Copy job link', icon: 'link' },
  { kind: 'separator' },
  { id: 'archive', label: 'Archive', icon: 'archive', description: 'Hide it from your lists. Nothing is deleted.' },
];

/** Every job, from saved to offer: stage tabs, search, "Needs you" and a table sorted by next step. */
@Component({
  selector: 'app-jobs-list',
  standalone: true,
  imports: [
    NgTemplateOutlet,
    FormsModule,
    RouterLink,
    ButtonDirective,
    CompanyAvatarComponent,
    ContextHelpComponent,
    IconComponent,
    MenuComponent,
    MenuTriggerDirective,
    ScoreRingComponent,
    SpinnerComponent,
    StatusPillComponent,
    MarkAppliedComponent,
    TrackJobDialogComponent,
  ],
  templateUrl: './jobs-list.component.html',
  styleUrl: './jobs-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JobsListComponent implements OnInit {
  private readonly jobsService = inject(JobsService);
  private readonly jobStatus = inject(JobStatusService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly apiError = inject(ApiErrorService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly reload$ = new Subject<void>();
  private readonly search$ = new Subject<string>();

  protected readonly newJobRoute = AppRoutes.NEW_JOB;
  protected readonly homeRoute = AppRoutes.DASHBOARD;
  protected readonly jobsRoute = AppRoutes.JOBS;
  protected readonly stages = JOB_STAGES;
  protected readonly rowMenu = ROW_MENU;

  protected readonly page = signal<JobListPage | null>(null);
  protected readonly failed = signal(false);
  protected readonly loadingMore = signal(false);
  protected readonly tab = signal<StageTab>('all');
  protected readonly query = signal('');
  protected readonly needsYou = signal(false);
  protected readonly trackOpen = signal(false);
  protected readonly busyJobId = signal<string | null>(null);
  /** Counts from the first, unfiltered load: the tabs keep them while filtering. */
  private readonly allStats = signal<JobListPage['stats'] | null>(null);
  private readonly allTotal = signal(0);

  protected readonly stats = computed(() => this.allStats() ?? this.page()?.stats ?? null);
  protected readonly total = computed(() => this.allTotal());
  protected readonly isEmpty = computed(() => this.allStats() !== null && this.allTotal() === 0);
  protected readonly filtered = computed(() => this.tab() !== 'all' || this.needsYou() || !!this.query());
  protected readonly openRows = computed(() => (this.page()?.items ?? []).filter((job) => this.tab() !== 'all' || job.stage !== 'closed'));
  protected readonly closedRows = computed(() => (this.tab() === 'all' ? (this.page()?.items ?? []).filter((job) => job.stage === 'closed') : []));
  protected readonly hasMore = computed(() => {
    const page = this.page();
    return !!page && page.items.length < page.total;
  });

  ngOnInit(): void {
    this.reload$
      .pipe(
        tap(() => this.failed.set(false)),
        switchMap(() => this.jobsService.list(this.buildQuery(0))),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (page) => this.onPage(page),
        error: () => this.failed.set(true),
      });
    this.search$
      .pipe(debounceTime(250), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => {
        this.query.set(value.trim());
        this.reload$.next();
      });
    this.reload$.next();
  }

  protected tabCount(stage: StageTab): number {
    const stats = this.stats();
    if (!stats) return 0;
    return stage === 'all' ? this.total() : (stats.byStage[stage] ?? 0);
  }

  protected selectTab(stage: StageTab): void {
    this.tab.set(stage);
    this.reload$.next();
  }

  protected onTabKey(event: KeyboardEvent, index: number): void {
    const tabs: StageTab[] = ['all', ...JOB_STAGES.map((stage) => stage.id)];
    let next: number | null = null;
    if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
    else if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
    if (next === null) return;
    event.preventDefault();
    this.selectTab(tabs[next]);
    const buttons = (event.currentTarget as HTMLElement).parentElement?.querySelectorAll<HTMLElement>('[role="tab"]');
    buttons?.[next]?.focus();
  }

  protected onSearch(value: string): void {
    this.search$.next(value);
  }

  protected toggleNeedsYou(): void {
    this.needsYou.update((on) => !on);
    this.reload$.next();
  }

  protected clearFilters(): void {
    this.tab.set('all');
    this.needsYou.set(false);
    this.query.set('');
    this.search$.next('');
    this.reload$.next();
  }

  protected loadMore(): void {
    const page = this.page();
    if (!page) return;
    this.loadingMore.set(true);
    this.jobsService
      .list(this.buildQuery(page.items.length))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (more) => {
          this.loadingMore.set(false);
          this.page.set({ ...more, items: [...page.items, ...more.items] });
        },
        error: () => this.loadingMore.set(false),
      });
  }

  protected score(job: JobListItem) {
    return jobScore(job);
  }

  protected step(job: JobListItem) {
    return nextStepView(job);
  }

  protected detail(job: JobListItem): string {
    const label = jobStatusInfo(job.status).label;
    const stage = JOB_STAGES.find((s) => s.id === job.stage)?.label;
    return label !== stage ? label : '';
  }

  protected updated(job: JobListItem): string {
    return timeAgo(job.updatedAt);
  }

  protected meta(job: JobListItem): string {
    return [job.companyName, job.location || job.workMode].filter(Boolean).join(' · ');
  }

  protected openRow(job: JobListItem, event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (target.closest('a, button, input, [role="menu"], [role="dialog"]')) return;
    void this.router.navigate([AppRoutes.JOBS, job.id]);
  }

  protected openJob(job: JobListItem, tab?: string): void {
    void this.router.navigate([AppRoutes.JOBS, job.id], tab ? { queryParams: { tab } } : {});
  }

  protected changeStatus(job: JobListItem, status: JobStatus, choice?: MarkAppliedChoice): void {
    this.busyJobId.set(job.id);
    this.jobStatus
      .change(job.id, status, choice ?? {}, () => this.reload$.next())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.busyJobId.set(null);
          this.reload$.next();
        },
        error: (error) => {
          this.busyJobId.set(null);
          this.toast.error('We couldn’t change the status', this.apiError.parse(error).message);
        },
      });
  }

  protected onRowMenu(job: JobListItem, id: string): void {
    if (id === 'open') this.openJob(job);
    else if (id === 'copy') this.copyLink(job);
    else if (id === 'archive') this.archive(job);
  }

  protected onTracked(job: JobRecord): void {
    this.trackOpen.set(false);
    this.toast.success('Job added', `${job.jobPosition} · ${job.companyName}`);
    this.reload$.next();
  }

  private copyLink(job: JobListItem): void {
    const url = job.jobUrl || `${location.origin}${AppRoutes.JOBS}/${job.id}`;
    void navigator.clipboard?.writeText(url).then(
      () => this.toast.success(job.jobUrl ? 'Job post link copied' : 'Link to this job copied'),
      () => this.toast.error('We couldn’t copy the link'),
    );
  }

  private archive(job: JobListItem): void {
    this.jobsService
      .archive(job.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.reload$.next();
          this.toast.success('Job archived', 'Hidden from your lists. Nothing was deleted.', {
            label: 'Undo',
            run: () => this.jobsService.unarchive(job.id).subscribe(() => this.reload$.next()),
          });
        },
        error: (error) => this.toast.error('We couldn’t archive this job', this.apiError.parse(error).message),
      });
  }

  private buildQuery(offset: number): JobListQuery {
    const tab = this.tab();
    return {
      q: this.query() || undefined,
      stage: tab === 'all' ? undefined : [tab],
      needsYou: this.needsYou() || undefined,
      sort: 'next_step',
      limit: JOBS_PAGE_SIZE,
      offset,
    };
  }

  private onPage(page: JobListPage): void {
    this.page.set(page);
    if (!this.filtered()) {
      this.allStats.set(page.stats);
      this.allTotal.set(page.total);
    }
    if (page.items.some((job) => job.activeRun)) {
      timer(RUN_POLL_MS * 2)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe(() => this.reload$.next());
    }
  }
}
