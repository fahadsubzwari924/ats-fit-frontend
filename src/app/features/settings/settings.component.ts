import { ChangeDetectionStrategy, Component, OnInit, computed, effect, inject } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AlertComponent, ButtonDirective, IconComponent, SpinnerComponent, type TairlyIconName } from '@shared/design-system';
import { AccountTabComponent } from './components/account-tab.component';
import { PaymentsTabComponent } from './components/payments-tab.component';
import { PlanTabComponent } from './components/plan-tab.component';
import { SettingsStore } from './settings.store';
import { SettingsTab } from './models/settings.model';
import { CONTACT_URL, PAYMENT_RETURN_PARAM, PAYMENT_RETURN_SUCCESS, PLAN_LIMITS } from './constants/settings.constants';
import { longDate, money, shortDay } from './utils/money.util';

const TABS: readonly { id: SettingsTab; label: string; icon: TairlyIconName }[] = [
  { id: 'plan', label: 'Plan and credits', icon: 'pie-chart' },
  { id: 'payments', label: 'Payments', icon: 'credit-card' },
  { id: 'account', label: 'Account', icon: 'user' },
];

/** Settings: Plan and credits, Payments, Account. Every screen says the plan, what's left and what you'll pay. */
@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [
    AccountTabComponent,
    AlertComponent,
    ButtonDirective,
    CurrencyPipe,
    IconComponent,
    PaymentsTabComponent,
    PlanTabComponent,
    RouterLink,
    SpinnerComponent,
  ],
  providers: [SettingsStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss',
})
export class SettingsComponent implements OnInit {
  protected readonly store = inject(SettingsStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly tabs = TABS;
  protected readonly tab = this.store.tab;
  protected readonly contactUrl = CONTACT_URL;
  protected readonly limits = PLAN_LIMITS;
  protected readonly longDate = longDate;
  protected readonly shortDay = shortDay;

  protected readonly heading = computed(() => {
    const o = this.store.overview();
    if (!o) return { title: 'Settings', sub: '' };
    const amount = money(o.nextChargeAmount ?? o.amount, o.currency);
    switch (o.status) {
      case 'active':
        return { title: 'You’re on Pro', sub: o.renewsOn ? `The next payment is ${amount} on ${longDate(o.renewsOn)}.` : '' };
      case 'scheduled_cancel':
        return { title: `You’re on Pro until ${longDate(o.endsOn)}`, sub: 'No more payments. After that you’re on Free.' };
      case 'past_due':
        return { title: 'You’re on Pro', sub: `Pro, ${o.billingCycle ?? 'monthly'}, ${money(o.amount, o.currency)}.` };
    }
    if (o.planSource === 'beta') {
      return {
        title: 'You’re on Pro for the beta',
        sub: o.betaEndsOn ? `Free until ${longDate(o.betaEndsOn)}. Nothing is charged.` : 'Nothing is charged.',
      };
    }
    if (o.planSource === 'granted') return { title: 'You’re on Pro', sub: 'We added Pro to your account. Nothing is charged.' };
    return { title: 'You’re on Free', sub: 'There’s nothing to pay and nothing to cancel.' };
  });

  protected readonly failed = computed(() => {
    const o = this.store.overview();
    return o?.status === 'past_due' && o.paymentFailed
      ? { amount: money(o.paymentFailed.amount, o.currency), date: longDate(o.paymentFailed.date) }
      : null;
  });

  constructor() {
    // Keep ?tab= in step with the tab, whoever changed it.
    effect(() => {
      const id = this.tab();
      const tab = id === 'plan' ? null : id;
      if (this.route.snapshot.queryParamMap.get('tab') === tab) return;
      this.router.navigate([], { relativeTo: this.route, queryParams: { tab }, queryParamsHandling: 'merge', replaceUrl: true });
    });
  }

  ngOnInit(): void {
    const params = this.route.snapshot.queryParamMap;
    const tab = params.get('tab') as SettingsTab | null;
    if (tab && TABS.some((t) => t.id === tab)) this.tab.set(tab);
    this.store.load();
    if (params.get(PAYMENT_RETURN_PARAM) === PAYMENT_RETURN_SUCCESS) {
      this.tab.set('plan');
      this.store.watchActivation();
      this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { [PAYMENT_RETURN_PARAM]: null },
        queryParamsHandling: 'merge',
        replaceUrl: true,
      });
    }
  }

  protected onTabKey(event: KeyboardEvent, index: number): void {
    let next = -1;
    if (event.key === 'ArrowRight') next = (index + 1) % TABS.length;
    else if (event.key === 'ArrowLeft') next = (index - 1 + TABS.length) % TABS.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = TABS.length - 1;
    if (next < 0) return;
    event.preventDefault();
    this.tab.set(TABS[next].id);
    document.getElementById(`st-tab-${TABS[next].id}`)?.focus();
  }

  protected checkAgain(): void {
    this.store.watchActivation();
  }
}
