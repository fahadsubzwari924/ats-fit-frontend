import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription, exhaustMap, filter, take, timer } from 'rxjs';
import { ToastService } from '@shared/design-system';
import { ApiErrorService } from '@shared/services/api-error.service';
import { UserState } from '@core/states/user.state';
import { SettingsService } from './services/settings.service';
import { AccountInfo, PaymentItem, SettingsTab, SubscriptionOverview } from './models/settings.model';
import { ACTIVATION_POLL_MS, ACTIVATION_SLOW_AFTER_MS } from './constants/settings.constants';

export type ActivationState = 'idle' | 'waiting' | 'done' | 'slow';

/** State of the Settings page, provided by the page. */
@Injectable()
export class SettingsStore {
  private readonly service = inject(SettingsService);
  private readonly userState = inject(UserState);
  private readonly toast = inject(ToastService);
  private readonly apiError = inject(ApiErrorService);
  private readonly destroyRef = inject(DestroyRef);
  private activationSub: Subscription | null = null;

  readonly tab = signal<SettingsTab>('plan');
  readonly overview = signal<SubscriptionOverview | null>(null);
  readonly overviewError = signal<string | null>(null);
  readonly payments = signal<PaymentItem[] | null>(null);
  readonly paymentsError = signal<string | null>(null);
  readonly account = signal<AccountInfo | null>(null);
  readonly activation = signal<ActivationState>('idle');
  readonly openingPortal = signal(false);

  /** A paid subscription, still renewing or retrying a payment. */
  readonly hasPaidPro = computed(() => {
    const status = this.overview()?.status;
    return status === 'active' || status === 'past_due' || status === 'scheduled_cancel';
  });
  /** Pro from the beta or a grant: nothing to pay or cancel. */
  readonly isUnpaidPro = computed(() => {
    const source = this.overview()?.planSource;
    return source === 'beta' || source === 'granted';
  });
  readonly isFree = computed(() => !this.hasPaidPro() && !this.isUnpaidPro());

  load(): void {
    this.overviewError.set(null);
    this.service
      .overview()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (overview) => this.overview.set(overview),
        error: (error) => this.overviewError.set(this.apiError.parse(error).message),
      });
    this.service
      .account()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (account) => this.account.set(account), error: () => undefined });
  }

  loadPayments(): void {
    if (this.payments()) return;
    this.paymentsError.set(null);
    this.service
      .payments()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (items) => this.payments.set(items),
        error: (error) => this.paymentsError.set(this.apiError.parse(error).message),
      });
  }

  /**
   * Back from checkout: the webhook that turns Pro on can land after the
   * user does, so ask until it is on. After a minute say the payment went
   * through and offer to check again.
   */
  watchActivation(): void {
    this.activationSub?.unsubscribe();
    this.activation.set('waiting');
    const startedAt = Date.now();
    this.activationSub = timer(0, ACTIVATION_POLL_MS)
      .pipe(
        exhaustMap(() => this.service.overview()),
        filter((overview) => {
          if (overview.status === 'active' || overview.status === 'past_due') return true;
          if (Date.now() - startedAt > ACTIVATION_SLOW_AFTER_MS) this.activation.set('slow');
          return false;
        }),
        take(1),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (overview) => {
          this.overview.set(overview);
          this.activation.set('done');
          this.payments.set(null);
          this.userState.refreshCurrentUser().subscribe({ error: () => undefined });
        },
        error: () => this.activation.set('slow'),
      });
  }

  dismissActivation(): void {
    this.activationSub?.unsubscribe();
    this.activation.set('idle');
  }

  /** Opens the payment partner's page in a new tab. The tab opens on the click, so pop-up blockers allow it. */
  openPortal(): void {
    if (this.openingPortal()) return;
    const tab = window.open('', '_blank');
    this.openingPortal.set(true);
    this.service.customerPortal().subscribe({
      next: (url) => {
        this.openingPortal.set(false);
        if (tab) {
          tab.opener = null;
          tab.location.href = url;
        } else {
          window.location.href = url;
        }
      },
      error: (error) => {
        this.openingPortal.set(false);
        tab?.close();
        this.toast.error('We couldn’t open your payment details', this.apiError.parse(error).message);
      },
    });
  }
}
