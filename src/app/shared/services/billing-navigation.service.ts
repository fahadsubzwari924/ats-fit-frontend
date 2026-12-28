import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { AppRoutes } from '@core/constants/app-routes.contant';

/**
 * Single entry point for going to the plan pages. Closes any open dialog
 * first: the plan pages are a destination, never a step on top of a modal.
 */
@Injectable({ providedIn: 'root' })
export class BillingNavigationService {
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);

  /** Settings, on Plan and credits. */
  goToBillingOverview(): void {
    this.dialog.closeAll();
    void this.router.navigateByUrl(AppRoutes.SETTINGS);
  }

  /** Free and Pro side by side, with the prices. */
  goToPlansSection(): void {
    this.dialog.closeAll();
    void this.router.navigateByUrl(AppRoutes.UPGRADE);
  }
}
