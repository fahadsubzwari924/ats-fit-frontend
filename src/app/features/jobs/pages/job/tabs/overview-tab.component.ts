import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { FeatureType } from '@core/enums/feature-type.enum';
import { QuotaState } from '@core/states/quota.state';
import { ButtonDirective, ContextHelpComponent, IconComponent, ScoreRingComponent, SpinnerComponent, ToastService } from '@shared/design-system';
import { ApiErrorService } from '@shared/services/api-error.service';
import { TrustBadgeComponent } from '../../../components/trust-badge/trust-badge.component';
import { JOB_DESCRIPTION_MAX, JOB_DESCRIPTION_MIN } from '../../../constants/tailoring.constants';
import { FitDimension } from '../../../models/fit.model';
import { JobsService } from '../../../services/jobs.service';
import { JobPageStore } from '../job-page.store';

interface FitRow {
  key: string;
  label: string;
  help: string;
  dimension: FitDimension;
  status: 'aligned' | 'partial' | 'gap';
}

const DIMENSIONS: readonly { key: 'techStack' | 'roleType' | 'experienceLevel'; label: string; help: string }[] = [
  { key: 'techStack', label: 'Tech stack', help: 'How many of the tools and languages in the job you have used, from your resume and answers.' },
  { key: 'roleType', label: 'Role type', help: 'How close your past roles are to this one, for example backend vs full-stack.' },
  { key: 'experienceLevel', label: 'Experience level', help: 'Your years and scope compared with what the job asks for.' },
];

/** Overview: the fit (why this score, strengths and gaps) and the job's details, template and Tailor. */
@Component({
  selector: 'app-job-overview-tab',
  standalone: true,
  imports: [FormsModule, ButtonDirective, ContextHelpComponent, IconComponent, ScoreRingComponent, SpinnerComponent, TrustBadgeComponent],
  templateUrl: './overview-tab.component.html',
  styleUrl: './tabs.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OverviewTabComponent {
  protected readonly store = inject(JobPageStore);
  private readonly jobsService = inject(JobsService);
  private readonly toast = inject(ToastService);
  private readonly apiError = inject(ApiErrorService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly resumeQuota = inject(QuotaState).quotaFor(FeatureType.RESUME_GENERATION);

  protected readonly maxLength = JOB_DESCRIPTION_MAX;
  protected readonly fit = computed(() => this.store.record()?.fitResult ?? null);
  protected readonly checking = signal(false);
  protected readonly saving = signal(false);
  protected readonly position = signal('');
  protected readonly company = signal('');
  protected readonly jobUrl = signal('');
  protected readonly description = signal('');
  protected readonly editingDescription = signal(false);

  protected readonly rows = computed<FitRow[]>(() => {
    const fit = this.fit();
    if (!fit?.dimensions) return [];
    return DIMENSIONS.filter((d) => fit.dimensions[d.key]).map((d) => {
      const dimension = fit.dimensions[d.key];
      const status = dimension.label === 'Aligned' ? 'aligned' : dimension.label === 'Partial' ? 'partial' : 'gap';
      return { key: d.key, label: d.label, help: d.help, dimension, status };
    });
  });
  protected readonly gaps = computed(() => {
    const fit = this.fit();
    if (!fit) return [];
    if (fit.gapDetails?.length) return fit.gapDetails.map((g) => ({ text: g.name, detail: g.mustHave ? 'Must-have' : 'Nice to have' }));
    return fit.gaps.map((text) => ({ text, detail: '' }));
  });
  protected readonly locked = computed(() => (this.fit()?.gapDetails ?? []).filter((g) => !g.inProfile).map((g) => g.name));
  protected readonly dirty = computed(() => {
    const record = this.store.record();
    if (!record) return false;
    return (
      this.position().trim() !== record.jobPosition ||
      this.company().trim() !== record.companyName ||
      this.jobUrl().trim() !== (record.jobUrl || '') ||
      this.description().trim() !== (record.jobDescription || '').trim()
    );
  });
  protected readonly creditLine = computed(() => {
    const quota = this.resumeQuota();
    return quota ? `Uses 1 credit · ${quota.remaining} of ${quota.allowed} left this month` : 'Uses 1 credit';
  });
  protected readonly canTailor = computed(() => (this.store.record()?.jobDescription ?? '').trim().length >= JOB_DESCRIPTION_MIN);

  constructor() {
    effect(() => {
      const record = this.store.record();
      if (!record) return;
      this.position.set(record.jobPosition);
      this.company.set(record.companyName);
      this.jobUrl.set(record.jobUrl || '');
      this.description.set(record.jobDescription || '');
    });
  }

  protected checkFit(): void {
    this.checking.set(true);
    this.jobsService
      .recheckFit(this.store.jobId())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.checking.set(false);
          this.store.setRecord({ ...result.job, fitResult: result.fit ?? result.job.fitResult });
          this.store.refreshSummary().subscribe();
          if (!result.fit) this.toast.error('We couldn’t check your fit', unavailableText(result.fitUnavailableReason));
        },
        error: (error) => {
          this.checking.set(false);
          this.toast.error('We couldn’t check your fit', this.apiError.parse(error).message);
        },
      });
  }

  protected save(): void {
    if (this.description().trim().length < JOB_DESCRIPTION_MIN) {
      this.toast.error('The description is too short', 'Paste the full post. It needs at least 20 characters.');
      return;
    }
    this.saving.set(true);
    this.store
      .saveDetails({
        jobPosition: this.position().trim(),
        companyName: this.company().trim(),
        jobUrl: this.jobUrl().trim(),
        jobDescription: this.description().trim(),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.editingDescription.set(false);
          this.toast.success('Job details saved');
        },
        error: (error) => {
          this.saving.set(false);
          this.toast.error('We couldn’t save the details', this.apiError.parse(error).message);
        },
      });
  }

  protected reset(): void {
    const record = this.store.record();
    if (!record) return;
    this.position.set(record.jobPosition);
    this.company.set(record.companyName);
    this.jobUrl.set(record.jobUrl || '');
    this.description.set(record.jobDescription || '');
    this.editingDescription.set(false);
  }
}

function unavailableText(reason: string | undefined): string {
  if (reason === 'limit_reached') return 'You’ve used this month’s fit checks. You can still tailor.';
  if (reason === 'no_resume') return 'Add your resume first.';
  return 'Try again in a minute.';
}
