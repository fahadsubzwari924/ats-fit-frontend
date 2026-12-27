import { Routes } from '@angular/router';
import { applicationsAccessGuard } from '@core/guards/applications-access.guard';
import { authGuard } from '@core/guards/auth.guard';
import { betaRedemptionGuard } from '@core/guards/beta-redemption.guard';
import { onboardingGuard } from '@core/guards/onboarding.guard';
import { publicGuard } from '@core/guards/public.guard';
import { LayoutComponent } from '@root/layout/layout.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'signin' },

  {
    path: '',
    component: LayoutComponent,
    canActivate: [authGuard, onboardingGuard, betaRedemptionGuard],
    children: [
      {
        path: 'dashboard',
        data: { title: 'Home' },
        canActivate: [authGuard],
        loadComponent: () => import('@features/dashboard/dashboard.component').then(m => m.DashboardComponent)
      },
      {
        path: 'applications',
        data: { title: 'Applications' },
        canActivate: [applicationsAccessGuard],
        loadComponent: () =>
          import('@features/applications/applications-page.component').then(m => m.ApplicationsPageComponent),
      },
      {
        path: 'billing',
        data: { title: 'Plan and billing' },
        canActivate: [authGuard],
        loadComponent: () => import('@features/billing/billing.component').then(m => m.BillingComponent)
      }
    ]
  },
  {
    path: 'onboarding',
    canActivate: [authGuard],
    loadComponent: () => import('@features/onboarding/onboarding.component').then(m => m.OnboardingComponent)
  },
  {
    path: 'signin',
    canActivate: [publicGuard],
    loadComponent: () => import('@features/authentication/components/signin/signin.component').then(m => m.SigninComponent)
  },
  {
    path: 'signup',
    canActivate: [publicGuard],
    loadComponent: () => import('@features/authentication/components/signup/signup.component').then(m => m.SignupComponent)
  },
  {
    path: 'forgot-password',
    canActivate: [publicGuard],
    loadComponent: () =>
      import('@features/authentication/components/forgot-password/forgot-password.component').then(
        (m) => m.ForgotPasswordComponent,
      ),
  },
  {
    path: 'reset-password',
    // No publicGuard: a reset link must open even when someone is signed in.
    loadComponent: () =>
      import('@features/authentication/components/reset-password/reset-password.component').then(
        (m) => m.ResetPasswordComponent,
      ),
  },
  {
    path: 'beta/redeem',
    canActivate: [authGuard],
    loadComponent: () => import('@features/beta-access/beta-redeem/beta-redeem.component').then(m => m.BetaRedeemComponent)
  },
  { path: '**', redirectTo: 'dashboard' },
];
