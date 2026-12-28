export type SubscriptionStatus = 'none' | 'active' | 'scheduled_cancel' | 'past_due' | 'expired';
export type ChargeOutcome = 'paid' | 'failed' | 'refunded';
export type PlanSource = 'subscription' | 'beta' | 'granted' | 'free';
export type BillingCycle = 'monthly' | 'yearly';
export type SignInMethod = 'google' | 'password';

/** `GET /subscriptions/me`. Amounts are in major units (dollars). */
export interface SubscriptionOverview {
  status: SubscriptionStatus;
  billingCycle: BillingCycle | null;
  amount: number | null;
  currency: string | null;
  startedAt: string | null;
  currentPeriodEnd: string | null;
  renewsOn: string | null;
  endsOn: string | null;
  nextChargeAmount: number | null;
  lastPayment: { date: string; amount: number; status: ChargeOutcome } | null;
  paymentFailed: { amount: number; date: string } | null;
  planSource: PlanSource;
  betaEndsOn: string | null;
  betaEndedOn: string | null;
  canStartCheckout: boolean;
  canStartAgainOn: string | null;
}

/** One row of `GET /subscriptions/payment-history`. */
export interface PaymentItem {
  id: string;
  date: string;
  description: string;
  amount: number;
  currency: string;
  status: ChargeOutcome;
}

/** One plan of `GET /subscriptions/plans`, priced by the payment partner. */
export interface PublicPlan {
  id: string;
  name: string;
  billingCycle: BillingCycle;
  priceCents: number | null;
  currency: string | null;
  displayPrice: string | null;
  standardPriceCents?: number;
  standardDisplayPrice?: string;
  isFoundingRate: boolean;
  savingsPercent: number | null;
}

/** The parts of `GET /subscriptions/user/subscriptions/:id` the cancel page needs. */
export interface SubscriptionRecord {
  id: string;
  is_active: boolean;
  is_cancelled: boolean;
  created_at: string;
}

/** The account fields of `GET /users/me` used by Settings. */
export interface AccountInfo {
  full_name: string | null;
  email: string;
  signInMethod: SignInMethod;
}

export type SettingsTab = 'plan' | 'payments' | 'account';
