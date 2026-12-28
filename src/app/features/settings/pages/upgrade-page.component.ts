import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AlertComponent, BadgeComponent, ButtonDirective, ContextHelpComponent, IconComponent } from '@shared/design-system';
import { ApiErrorService } from '@shared/services/api-error.service';
import { SettingsService } from '../services/settings.service';
import { BillingCycle, PublicPlan, SubscriptionOverview } from '../models/settings.model';
import { PLAN_LIMITS } from '../constants/settings.constants';
import { longDate, money, renewalFromToday } from '../utils/money.util';

interface PlanChoice {
  plan: PublicPlan;
  cycle: BillingCycle;
  title: string;
  price: string;
  per: string;
  note: string;
}

/** Free and Pro side by side, then monthly or yearly, then the payment partner's checkout page. */
@Component({
  selector: 'app-upgrade-page',
  standalone: true,
  imports: [AlertComponent, BadgeComponent, ButtonDirective, ContextHelpComponent, IconComponent, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './upgrade-page.component.html',
  styleUrl: './settings-pages.scss',
})
export class UpgradePageComponent implements OnInit {
  private readonly service = inject(SettingsService);
  private readonly apiError = inject(ApiErrorService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly limits = PLAN_LIMITS;
  protected readonly longDate = longDate;
  protected readonly overview = signal<SubscriptionOverview | null>(null);
  protected readonly plans = signal<PublicPlan[] | null>(null);
  protected readonly loadError = signal<string | null>(null);
  protected readonly cycle = signal<BillingCycle>('monthly');
  protected readonly starting = signal(false);
  protected readonly startError = signal<string | null>(null);

  /** Paid Pro plans with a price; plans the payment partner hasn't priced are left out. */
  protected readonly choices = computed<PlanChoice[]>(() =>
    (this.plans() ?? [])
      .filter((p) => p.priceCents !== null && (p.billingCycle === 'monthly' || p.billingCycle === 'yearly'))
      .sort((a, b) => (a.billingCycle === 'monthly' ? -1 : 1) - (b.billingCycle === 'monthly' ? -1 : 1))
      .map((plan) => {
        const yearly = plan.billingCycle === 'yearly';
        const price = plan.displayPrice ?? money((plan.priceCents ?? 0) / 100, plan.currency);
        const monthlyEquivalent = yearly ? money((plan.priceCents ?? 0) / 100 / 12, plan.currency) : '';
        const notes: string[] = [];
        if (yearly && monthlyEquivalent) notes.push(`${monthlyEquivalent} a month, paid once a year`);
        if (plan.isFoundingRate && plan.standardDisplayPrice) notes.push(`Usually ${plan.standardDisplayPrice} ${yearly ? 'a year' : 'a month'}`);
        return {
          plan,
          cycle: plan.billingCycle,
          title: yearly ? 'Yearly' : 'Monthly',
          price,
          per: yearly ? 'a year' : 'a month',
          note: notes.join(' · '),
        };
      }),
  );

  protected readonly today = computed(() => {
    const o = this.overview();
    if (!o) return '';
    if (o.status === 'active' || o.status === 'past_due' || o.status === 'scheduled_cancel') return 'You’re on Pro today.';
    return o.planSource === 'beta' ? 'You’re on Pro for the beta today.' : 'You’re on Free today.';
  });

  protected readonly selected = computed<PlanChoice | null>(() => this.choices().find((c) => c.cycle === this.cycle()) ?? this.choices()[0] ?? null);
  protected readonly renewsOn = computed(() => longDate(renewalFromToday(this.selected()?.cycle ?? 'monthly')));

  ngOnInit(): void {
    forkJoin({ overview: this.service.overview(), plans: this.service.plans() })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ overview, plans }) => {
          this.overview.set(overview);
          this.plans.set(plans);
        },
        error: (error) => this.loadError.set(this.apiError.parse(error).message),
      });
  }

  protected checkout(): void {
    const choice = this.selected();
    if (!choice || this.starting()) return;
    this.starting.set(true);
    this.startError.set(null);
    this.service.checkout(choice.plan.id).subscribe({
      next: (url) => (window.location.href = url),
      error: (error) => {
        this.starting.set(false);
        this.startError.set(this.apiError.parse(error).message);
      },
    });
  }

  protected stayOnFree(): void {
    void this.router.navigateByUrl('/settings');
  }
}
