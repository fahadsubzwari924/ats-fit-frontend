import { inject, Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, Router } from '@angular/router';
import { AppRoutes } from '@core/constants/app-routes.contant';
import { BetaState } from '@core/states/beta.state';
import { UserState } from '@core/states/user.state';
import { LoginResponse } from '@features/authentication/models/login-response.model';
import { BetaApiService } from '@shared/services/beta-api.service';
import { StorageService } from '@shared/services/storage.service';

/**
 * What happens after any successful sign-in or sign-up (email or Google):
 * keep the session, then go where the person was headed.
 */
@Injectable({ providedIn: 'root' })
export class AuthSessionService {
  private readonly router = inject(Router);
  private readonly storageService = inject(StorageService);
  private readonly userState = inject(UserState);
  private readonly betaApiService = inject(BetaApiService);
  private readonly betaState = inject(BetaState);

  /** Returns false when the response holds no session. */
  start(response: LoginResponse, route: ActivatedRouteSnapshot): boolean {
    if (!response.user || !response.accessToken) return false;
    this.storageService.setToken(response.accessToken);
    this.userState.setUser(response.user);
    this.navigateAfterSignIn(route);
    return true;
  }

  private navigateAfterSignIn(route: ActivatedRouteSnapshot): void {
    const redeemUrl = this.betaRedeemUrl(route);
    if (redeemUrl) {
      void this.router.navigateByUrl(redeemUrl);
      return;
    }
    const returnUrl = route.queryParamMap.get('returnUrl');
    const safeReturnUrl = returnUrl?.startsWith('/') && !returnUrl.startsWith('//') ? returnUrl : null;

    this.betaApiService.getStatus().subscribe({
      next: (status) => {
        this.betaState.setStatus(status);
        if (safeReturnUrl) void this.router.navigateByUrl(safeReturnUrl);
        else if (status.status === 'pending') void this.router.navigateByUrl(AppRoutes.BETA_REDEEM);
        else void this.router.navigateByUrl(AppRoutes.DASHBOARD);
      },
      error: () => void this.router.navigateByUrl(safeReturnUrl ?? AppRoutes.DASHBOARD),
    });
  }

  /** A beta invite link carries `code` (and maybe `email`) through sign-in. */
  private betaRedeemUrl(route: ActivatedRouteSnapshot): string | null {
    const code = route.queryParamMap.get('code');
    if (!code) return null;
    const email = route.queryParamMap.get('email');
    const params = new URLSearchParams({ code, ...(email ? { email } : {}) });
    return `${AppRoutes.BETA_REDEEM}?${params.toString()}`;
  }
}
