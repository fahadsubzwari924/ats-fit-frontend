import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { BadgeComponent, ButtonDirective, ContextHelpComponent, IconComponent } from '@shared/design-system';
import { SettingsStore } from '../settings.store';
import { ChargeOutcome } from '../models/settings.model';
import { longDate, money } from '../utils/money.util';

const STATUS: Record<ChargeOutcome, { label: string; tone: 'success' | 'danger' | 'neutral' }> = {
  paid: { label: 'Paid', tone: 'success' },
  failed: { label: 'Failed', tone: 'danger' },
  refunded: { label: 'Refunded', tone: 'neutral' },
};

/** Payments: date, what it was, amount and status. Card and receipts live with the payment partner. */
@Component({
  selector: 'app-payments-tab',
  standalone: true,
  imports: [BadgeComponent, ButtonDirective, ContextHelpComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './settings-tabs.scss',
  template: `
    @if (store.paymentsError(); as message) {
      <div class="tl-card st-empty" role="alert">
        <p class="st-strong">We couldn't load your payments</p>
        <p class="st-muted">{{ message }}</p>
      </div>
    } @else if (store.payments() === null) {
      <p class="st-muted">Loading your payments…</p>
    } @else if (!store.payments()!.length) {
      <div class="tl-card st-empty">
        <span class="st-empty__icon"><app-icon name="credit-card" [size]="24" /></span>
        <h2 class="st-h2">No payments. {{ store.hasPaidPro() ? 'Your first one shows up here soon.' : 'Free never charges you.' }}</h2>
        <p class="st-muted">If you start Pro one day, each payment shows up here with its date, amount and status.</p>
      </div>
    } @else {
      <section class="st-section" aria-labelledby="st-pay">
        <div class="st-section__head">
          <h2 id="st-pay" class="st-h2">Your payments</h2>
          <button appButton variant="ghost" size="sm" type="button" [loading]="store.openingPortal()" (click)="store.openPortal()">
            Manage payment and receipts <app-icon name="external-link" [size]="16" />
          </button>
        </div>
        <div class="tl-card st-table-wrap">
          <table class="st-table">
            <caption class="tl-sr-only">Your payments</caption>
            <thead>
              <tr><th scope="col">Date</th><th scope="col">What it was</th><th scope="col" class="st-num">Amount</th><th scope="col">Status</th></tr>
            </thead>
            <tbody>
              @for (p of store.payments(); track p.id) {
                <tr>
                  <td class="tl-num">{{ date(p.date) }}</td>
                  <td>{{ p.description }}</td>
                  <td class="st-num tl-num">{{ amount(p.amount, p.currency) }}</td>
                  <td><app-badge [tone]="status[p.status].tone">{{ status[p.status].label }}</app-badge></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <p class="st-small st-muted st-inline">
          Your card and receipts are on our payment partner's secure page. It opens in a new tab.
          <app-context-help term="Payment details">
            Card details live with our payment partner, outside Tairly. We never see them or ask for them.
          </app-context-help>
        </p>
      </section>
    }
  `,
})
export class PaymentsTabComponent implements OnInit {
  protected readonly store = inject(SettingsStore);
  protected readonly status = STATUS;
  protected readonly date = longDate;
  protected readonly amount = money;

  ngOnInit(): void {
    this.store.loadPayments();
  }
}
