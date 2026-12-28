import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { AlertComponent, ButtonDirective, IconComponent } from '@shared/design-system';
import { ApiErrorService } from '@shared/services/api-error.service';
import { UserState } from '@core/states/user.state';
import { SettingsService } from '../services/settings.service';
import { SubscriptionOverview } from '../models/settings.model';
import { PLAN_LIMITS } from '../constants/settings.constants';
import { longDate, money } from '../utils/money.util';

/** Cancel Pro: what you keep, what changes, what never goes away. No guilt, survey or discount. */
@Component({
  selector: 'app-cancel-page',
  standalone: true,
  imports: [AlertComponent, ButtonDirective, IconComponent, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './cancel-page.component.html',
  styleUrl: './settings-pages.scss',
})
export class CancelPageComponent implements OnInit {
  private readonly service = inject(SettingsService);
  private readonly userState = inject(UserState);
  private readonly apiError = inject(ApiErrorService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly limits = PLAN_LIMITS;
  protected readonly overview = signal<SubscriptionOverview | null>(null);
  protected readonly loadError = signal<string | null>(null);
  protected readonly cancelling = signal(false);
  protected readonly failed = signal(false);
  protected readonly endedOn = signal<string | null>(null);

  protected readonly paidUntil = computed(() => longDate(this.endedOn() ?? this.overview()?.renewsOn ?? this.overview()?.currentPeriodEnd));
  protected readonly renewal = computed(() => {
    const o = this.overview();
    return o ? money(o.nextChargeAmount ?? o.amount, o.currency) : '';
  });
  protected readonly canCancel = computed(() => {
    const status = this.overview()?.status;
    return status === 'active' || status === 'past_due';
  });

  ngOnInit(): void {
    this.service
      .overview()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (o) => {
          this.overview.set(o);
          if (o.status === 'scheduled_cancel') this.endedOn.set(o.endsOn);
        },
        error: (error) => this.loadError.set(this.apiError.parse(error).message),
      });
  }

  protected cancel(): void {
    const userId = this.userState.currentUser()?.id;
    if (!userId || this.cancelling()) return;
    this.cancelling.set(true);
    this.failed.set(false);
    this.service.renewingSubscription(userId).subscribe({
      next: (subscription) => {
        if (!subscription) {
          this.cancelling.set(false);
          this.failed.set(true);
          return;
        }
        this.service.cancel(subscription.id).subscribe({
          next: ({ endsOn }) => {
            this.cancelling.set(false);
            this.endedOn.set(endsOn ?? this.overview()?.renewsOn ?? null);
            this.userState.refreshCurrentUser().subscribe({ error: () => undefined });
          },
          error: () => {
            this.cancelling.set(false);
            this.failed.set(true);
          },
        });
      },
      error: () => {
        this.cancelling.set(false);
        this.failed.set(true);
      },
    });
  }
}
