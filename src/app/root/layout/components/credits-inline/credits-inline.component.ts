import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { QuotaState } from '@core/states/quota.state';
import { UserState } from '@core/states/user.state';
import { FeatureType } from '@core/enums/feature-type.enum';
import { AppRoutes } from '@core/constants/app-routes.contant';
import { BadgeComponent, IconComponent } from '@shared/design-system';

/** Low when one resume is left or 80% or more is used. */
const LOW_REMAINING = 1;
const LOW_PERCENT_USED = 80;

/**
 * The one place usage shows in the app: resumes left this period, with the
 * reset date. Pro users see a Pro badge instead.
 */
@Component({
  selector: 'app-credits-inline',
  standalone: true,
  imports: [RouterLink, DatePipe, BadgeComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    @if (isPro()) {
      <app-badge tone="primary">Pro</app-badge>
    } @else {
      @if (quota(); as q) {
      <a
        class="tl-credits-inline tl-focus"
        [class.tl-credits-inline--low]="isLow()"
        [routerLink]="settingsRoute"
        [attr.aria-label]="ariaLabel()"
        [title]="'Resets ' + (q.resetDate | date: 'MMM d')"
      >
        @if (isLow()) {
          <app-icon name="alert-triangle" [size]="14" />
        }
        <span><span class="tl-credits-inline__text tl-num">{{ q.remaining }}</span> {{ q.remaining === 1 ? 'resume' : 'resumes' }} left</span>
        <span class="tl-credits-inline__meter" aria-hidden="true">
          <span [style.width.%]="q.percentage"></span>
        </span>
      </a>
      }
    }
  `,
  styles: `
    a.tl-credits-inline { text-decoration: none; }
    a.tl-credits-inline:hover { background: var(--surface-hover); border-color: var(--border-strong); }
  `,
})
export class CreditsInlineComponent {
  private readonly quotaState = inject(QuotaState);
  private readonly userState = inject(UserState);

  protected readonly settingsRoute = AppRoutes.SETTINGS;
  protected readonly isPro = this.userState.isPremiumUser;
  protected readonly quota = this.quotaState.quotaFor(FeatureType.RESUME_GENERATION);

  protected readonly isLow = computed(() => {
    const q = this.quota();
    return !!q && (q.remaining <= LOW_REMAINING || q.percentage >= LOW_PERCENT_USED);
  });

  protected readonly ariaLabel = computed(() => {
    const q = this.quota();
    if (!q) return '';
    const reset = q.resetDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return `${q.remaining} of ${q.allowed} resumes left. Resets ${reset}. Open plan and billing.`;
  });
}
