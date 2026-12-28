import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AppRoutes } from '@core/constants/app-routes.contant';
import { FeatureType } from '@core/enums/feature-type.enum';
import { QuotaState } from '@core/states/quota.state';
import { ButtonDirective, ContextHelpComponent, IconComponent, ToastService } from '@shared/design-system';
import { ApiErrorService } from '@shared/services/api-error.service';
import { TrustBadgeComponent } from '../../components/trust-badge/trust-badge.component';
import { JOB_DESCRIPTION_MAX, JOB_DESCRIPTION_MIN } from '../../constants/tailoring.constants';
import { JobsService } from '../../services/jobs.service';

/** "Add the job": paste a description, check the fit (free) and open the job's page. */
@Component({
  selector: 'app-add-job',
  standalone: true,
  imports: [FormsModule, RouterLink, ButtonDirective, ContextHelpComponent, IconComponent, TrustBadgeComponent],
  templateUrl: './add-job.component.html',
  styleUrl: './add-job.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddJobComponent {
  private readonly jobsService = inject(JobsService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly apiError = inject(ApiErrorService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fitQuota = inject(QuotaState).quotaFor(FeatureType.JOB_RELEVANCE_SCORE);

  protected readonly jobsRoute = AppRoutes.JOBS;
  protected readonly maxLength = JOB_DESCRIPTION_MAX;
  protected readonly description = signal('');
  protected readonly position = signal('');
  protected readonly company = signal('');
  protected readonly jobUrl = signal('');
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly submitted = signal(false);

  protected readonly length = computed(() => this.description().length);
  protected readonly words = computed(() => this.description().trim().split(/\s+/).filter(Boolean).length);
  protected readonly enough = computed(() => this.description().trim().length >= JOB_DESCRIPTION_MIN);
  protected readonly fitLine = computed(() => {
    const quota = this.fitQuota();
    if (!quota) return 'Free · uses a fit check, never a resume credit';
    const after = Math.max(0, quota.remaining - 1);
    return quota.remaining > 0 ? `Free · ${after} of ${quota.allowed} fit checks left after this` : 'No fit checks left this month. We’ll still save the job.';
  });

  protected submit(): void {
    this.submitted.set(true);
    if (!this.enough()) return;
    this.error.set('');
    this.saving.set(true);
    this.jobsService
      .create({
        jobDescription: this.description().trim(),
        jobPosition: this.position().trim() || undefined,
        companyName: this.company().trim() || undefined,
        jobUrl: this.jobUrl().trim() || undefined,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => void this.router.navigate([AppRoutes.JOBS, result.job.id]),
        error: (error) => {
          this.saving.set(false);
          const message = this.apiError.parse(error).message;
          this.error.set(message);
          this.toast.error('We couldn’t save this job', message);
        },
      });
  }
}
