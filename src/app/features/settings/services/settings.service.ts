import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_ROUTES } from '@core/constants/api.constant';
import { ApiResponse } from '@core/models/response/api-response.model';
import {
  AccountInfo,
  PaymentItem,
  PublicPlan,
  SubscriptionOverview,
  SubscriptionRecord,
} from '../models/settings.model';

const route = API_ROUTES.createAPIRoute;
const S = API_ROUTES.SUBSCRIPTIONS;

function data<T>(response: ApiResponse<unknown>): T {
  return response.data as T;
}

/** Settings: plan, payments, checkout, cancelling and the account. */
@Injectable({ providedIn: 'root' })
export class SettingsService {
  private readonly http = inject(HttpClient);

  overview(): Observable<SubscriptionOverview> {
    return this.http.get<ApiResponse<unknown>>(route(S.OVERVIEW)).pipe(map(data<SubscriptionOverview>));
  }

  payments(): Observable<PaymentItem[]> {
    return this.http
      .get<ApiResponse<unknown>>(route(S.PAYMENT_HISTORY))
      .pipe(map((r) => data<{ items: PaymentItem[] }>(r)?.items ?? []));
  }

  plans(): Observable<PublicPlan[]> {
    return this.http.get<ApiResponse<unknown>>(route(S.PLANS)).pipe(map((r) => data<PublicPlan[]>(r) ?? []));
  }

  /** The payment partner's page for card and receipts; made fresh on each click. */
  customerPortal(): Observable<string> {
    return this.http.post<ApiResponse<unknown>>(route(S.CUSTOMER_PORTAL), {}).pipe(map((r) => data<{ url: string }>(r).url));
  }

  /** Starts checkout for a plan; returns the payment partner's checkout URL. */
  checkout(planId: string): Observable<string> {
    return this.http
      .post<ApiResponse<unknown>>(route(S.CHECKOUT), { plan_id: planId })
      .pipe(map((r) => data<{ checkoutUrl: string }>(r).checkoutUrl));
  }

  /** The subscription that renews now, if any (the cancel endpoint needs its id). */
  renewingSubscription(userId: string): Observable<SubscriptionRecord | null> {
    return this.http.get<ApiResponse<unknown>>(route(`${S.USER_SUBSCRIPTION}/${userId}`)).pipe(
      map((r) => {
        const list = data<SubscriptionRecord[]>(r) ?? [];
        return (
          list
            .filter((s) => s.is_active && !s.is_cancelled)
            .sort((a, b) => b.created_at.localeCompare(a.created_at))[0] ?? null
        );
      }),
    );
  }

  cancel(subscriptionId: string): Observable<{ endsOn: string | null }> {
    return this.http
      .delete<ApiResponse<unknown>>(route(S.CANCEL(subscriptionId)))
      .pipe(map((r) => ({ endsOn: data<{ subscription?: { endsOn?: string } }>(r)?.subscription?.endsOn ?? null })));
  }

  account(): Observable<AccountInfo> {
    return this.http.get<ApiResponse<unknown>>(route(API_ROUTES.USER.ME)).pipe(map(data<AccountInfo>));
  }

  updateName(fullName: string): Observable<AccountInfo> {
    return this.http
      .patch<ApiResponse<unknown>>(route(API_ROUTES.USER.ME), { full_name: fullName })
      .pipe(map(data<AccountInfo>));
  }

  deleteAccount(confirm: string): Observable<void> {
    return this.http.delete(route(API_ROUTES.USER.ME), { body: { confirm } }).pipe(map(() => undefined));
  }

  sendPasswordReset(email: string): Observable<void> {
    return this.http.post(route(API_ROUTES.AUTH.FORGOT_PASSWORD), { email }).pipe(map(() => undefined));
  }
}
