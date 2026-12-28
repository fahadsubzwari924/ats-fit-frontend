import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, effect, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AppRoutes } from '@core/constants/app-routes.contant';
import {
  ButtonDirective,
  CompanyAvatarComponent,
  DialogComponent,
  IconComponent,
  JobStatus,
  MenuComponent,
  MenuEntry,
  MenuTriggerDirective,
  ScoreRingComponent,
  SpinnerComponent,
  StatusPillComponent,
  ToastService,
  scoreBandOf,
} from '@shared/design-system';
import { ApiErrorService } from '@shared/services/api-error.service';
import { JobStatusService } from '../../services/job-status.service';
import { JobsService } from '../../services/jobs.service';
import { timeAgo } from '../../utils/relative-time.util';
import { JOB_TABS, JobPageStore, JobTab } from './job-page.store';
import { OverviewTabComponent } from './tabs/overview-tab.component';
import { ResumeTabComponent } from './tabs/resume-tab.component';
import { LetterTabComponent } from './tabs/letter-tab.component';
import { ApplicationTabComponent } from './tabs/application-tab.component';
import { NotesTabComponent } from './tabs/notes-tab.component';

/** One job: fit, tailored resume, cover letter, where you applied and notes, as tabs. */
const WORK_MODE_LABELS: Record<string, string> = { remote: 'Remote', hybrid: 'Hybrid', onsite: 'On-site', on_site: 'On-site' };

@Component({
  selector: 'app-job-page',
  standalone: true,
  imports: [
    RouterLink,
    ButtonDirective,
    CompanyAvatarComponent,
    DialogComponent,
    IconComponent,
    MenuComponent,
    MenuTriggerDirective,
    ScoreRingComponent,
    SpinnerComponent,
    StatusPillComponent,
    OverviewTabComponent,
    ResumeTabComponent,
    LetterTabComponent,
    ApplicationTabComponent,
    NotesTabComponent,
  ],
  providers: [JobPageStore],
  templateUrl: './job-page.component.html',
  styleUrl: './job-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JobPageComponent implements OnInit {
  protected readonly store = inject(JobPageStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly jobsService = inject(JobsService);
  private readonly jobStatus = inject(JobStatusService);
  private readonly toast = inject(ToastService);
  private readonly apiError = inject(ApiErrorService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly jobsRoute = AppRoutes.JOBS;
  protected readonly job = this.store.summary;
  protected readonly tab = this.store.tab;
  protected readonly tabs = computed(() => {
    const job = this.job();
    const generation = job?.latestGeneration;
    return [
      { id: 'overview' as JobTab, label: 'Overview', count: '' },
      { id: 'resume' as JobTab, label: 'Resume', count: this.store.isTailoring() ? 'Working' : generation ? '' : 'Not yet' },
      { id: 'letter' as JobTab, label: 'Cover letter', count: generation?.hasCoverLetter ? '' : 'Not yet' },
      { id: 'application' as JobTab, label: 'Application', count: '' },
      { id: 'notes' as JobTab, label: 'Notes', count: job?.notesCount ? String(job.notesCount) : '' },
    ];
  });
  protected readonly meta = computed(() => {
    const job = this.job();
    if (!job) return [];
    const mode = job.workMode ? WORK_MODE_LABELS[job.workMode] ?? job.workMode : null;
    const sameAsLocation = !!mode && mode.toLowerCase() === (job.location ?? '').toLowerCase();
    return [job.companyName, job.location, sameAsLocation ? null : mode].filter((part): part is string => !!part);
  });
  protected readonly added = computed(() => timeAgo(this.job()?.createdAt));
  protected readonly match = computed(() => this.job()?.latestGeneration?.matchScore ?? null);
  protected readonly band = computed(() => {
    const match = this.match();
    return match ? scoreBandOf(match.after) : null;
  });
  protected readonly menu = computed<MenuEntry[]>(() => [
    { id: 'edit', label: 'Edit job details', icon: 'pencil' },
    { id: 'copy', label: 'Copy job link', icon: 'link' },
    { kind: 'separator' },
    this.job()?.archivedAt
      ? { id: 'unarchive', label: 'Bring back', icon: 'rotate-ccw' }
      : { id: 'archive', label: 'Archive job', icon: 'archive', description: 'Hide it from your lists. Nothing is deleted.' },
  ]);

  constructor() {
    effect(() => {
      const tab = this.tab();
      const current = this.route.snapshot.queryParamMap.get('tab');
      if (this.store.jobId() && current !== tab) {
        void this.router.navigate([], { queryParams: { tab: tab === 'overview' ? null : tab }, queryParamsHandling: 'merge', replaceUrl: true });
      }
    });
  }

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const id = params.get('id');
      if (id) this.store.load(id);
    });
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const tab = params.get('tab') as JobTab | null;
      this.store.tab.set(tab && JOB_TABS.includes(tab) ? tab : 'overview');
    });
  }

  protected selectTab(tab: JobTab): void {
    this.store.tab.set(tab);
  }

  protected onTabKey(event: KeyboardEvent, index: number): void {
    const tabs = this.tabs();
    let next: number | null = null;
    if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
    else if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = tabs.length - 1;
    if (next === null) return;
    event.preventDefault();
    this.selectTab(tabs[next].id);
    (event.currentTarget as HTMLElement).parentElement?.querySelectorAll<HTMLElement>('[role="tab"]')[next]?.focus();
  }

  protected primary(): void {
    if (this.store.generationId()) {
      this.store.downloadResume();
      return;
    }
    this.store.tab.set('overview');
    this.store.tailor();
  }

  protected changeStatus(status: JobStatus): void {
    this.jobStatus
      .change(this.store.jobId(), status, {}, () => this.reloadAll())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (record) => {
          this.store.setRecord(record);
          this.store.refreshSummary().subscribe();
        },
        error: (error) => this.toast.error('We couldn’t change the status', this.apiError.parse(error).message),
      });
  }

  protected onMenu(id: string): void {
    const job = this.job();
    if (!job) return;
    if (id === 'edit') {
      this.store.tab.set('overview');
      setTimeout(() => document.getElementById('job-details')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    } else if (id === 'copy') {
      const url = job.jobUrl || location.href;
      void navigator.clipboard?.writeText(url).then(() => this.toast.success(job.jobUrl ? 'Job post link copied' : 'Link to this job copied'));
    } else if (id === 'archive') {
      this.jobsService.archive(job.id).subscribe({
        next: () => {
          this.toast.success('Job archived', 'Hidden from your lists. Nothing was deleted.', {
            label: 'Undo',
            run: () => this.jobsService.unarchive(job.id).subscribe(() => this.store.refreshSummary().subscribe()),
          });
          this.store.refreshSummary().subscribe();
        },
        error: (error) => this.toast.error('We couldn’t archive this job', this.apiError.parse(error).message),
      });
    } else if (id === 'unarchive') {
      this.jobsService.unarchive(job.id).subscribe(() => {
        this.toast.success('Job is back in your lists');
        this.store.refreshSummary().subscribe();
      });
    }
  }

  private reloadAll(): void {
    this.store.refreshSummary().subscribe();
    this.store.refreshRecord();
  }
}
