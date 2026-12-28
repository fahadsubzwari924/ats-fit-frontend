import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ButtonDirective, ContextHelpComponent, IconComponent } from '@shared/design-system';
import { QuotaState } from '@core/states/quota.state';
import { CREDIT_ROWS, PLAN_LIMITS } from '../constants/settings.constants';
import { SettingsStore } from '../settings.store';
import { longDate, money, shortDay } from '../utils/money.util';

/** Plan and credits: what's left, when it resets, and what the plan costs. */
@Component({
  selector: 'app-plan-tab',
  standalone: true,
  imports: [ButtonDirective, ContextHelpComponent, IconComponent, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './plan-tab.component.html',
  styleUrl: './settings-tabs.scss',
})
export class PlanTabComponent {
  protected readonly store = inject(SettingsStore);
  private readonly quotaState = inject(QuotaState);

  protected readonly longDate = longDate;
  protected readonly limits = PLAN_LIMITS;

  protected readonly credits = computed(() =>
    CREDIT_ROWS.map((row) => {
      const q = this.quotaState.quotaFor(row.feature)();
      const used = q?.used ?? 0;
      const limit = q?.allowed ?? 0;
      const left = Math.max(0, limit - used);
      return { ...row, used, limit, left, resetDate: q?.resetDate ?? null };
    }).filter((row) => row.limit > 0),
  );

  protected readonly resets = computed(() => shortDay(this.credits()[0]?.resetDate ?? null));
  protected readonly ov = this.store.overview;

  protected readonly price = computed(() => {
    const o = this.ov();
    if (!o?.amount) return '';
    return `${money(o.amount, o.currency)} a ${o.billingCycle === 'yearly' ? 'year' : 'month'}`;
  });

  /** "Pro renews on …" or "Pro ends on …", said apart from the credits reset. */
  protected readonly proDate = computed(() => {
    const o = this.ov();
    if (!o) return '';
    if (o.status === 'scheduled_cancel' && o.endsOn) return `Pro ends on ${longDate(o.endsOn)}`;
    if (o.planSource === 'beta' && o.betaEndsOn) return `Beta Pro ends on ${longDate(o.betaEndsOn)}`;
    if ((o.status === 'active' || o.status === 'past_due') && o.renewsOn) return `Pro renews on ${longDate(o.renewsOn)}`;
    return '';
  });

  protected readonly lastPayment = computed(() => {
    const p = this.ov()?.lastPayment;
    if (!p) return null;
    const label = { paid: 'Paid', failed: 'Failed', refunded: 'Refunded' }[p.status];
    return { amount: `${money(p.amount, this.ov()?.currency)} · ${label}`, date: longDate(p.date) };
  });

  /** On Free with nothing left this month: offer Pro once, and say when waiting is enough. */
  protected readonly outOfResumes = computed(() => {
    const resumes = this.credits().find((c) => c.term === 'Tailored resume');
    return !!resumes && resumes.left === 0;
  });
}
