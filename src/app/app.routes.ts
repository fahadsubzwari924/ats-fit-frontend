import { Routes } from '@angular/router';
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
        loadComponent: () => import('@features/home/home.component').then((m) => m.HomeComponent),
      },
      {
        path: 'jobs',
        data: { title: 'Jobs' },
        loadComponent: () => import('@features/jobs/pages/jobs-list/jobs-list.component').then((m) => m.JobsListComponent),
      },
      {
        path: 'resume',
        data: { title: 'My resume' },
        loadComponent: () => import('@features/my-resume/my-resume.component').then((m) => m.MyResumeComponent),
      },
      {
        path: 'jobs/new',
        data: { title: 'Add a job' },
        loadComponent: () => import('@features/jobs/pages/add-job/add-job.component').then((m) => m.AddJobComponent),
      },
      {
        path: 'jobs/:id',
        data: { title: 'Job' },
        loadComponent: () => import('@features/jobs/pages/job/job-page.component').then((m) => m.JobPageComponent),
      },
      // Jobs and applications are one list now.
      { path: 'applications', redirectTo: 'jobs' },
      {
        path: 'settings',
        data: { title: 'Settings' },
        loadComponent: () => import('@features/settings/settings.component').then((m) => m.SettingsComponent),
      },
      {
        path: 'settings/upgrade',
        data: { title: 'Pro' },
        loadComponent: () =>
          import('@features/settings/pages/upgrade-page.component').then((m) => m.UpgradePageComponent),
      },
      {
        path: 'settings/cancel',
        data: { title: 'Cancel Pro' },
        loadComponent: () => import('@features/settings/pages/cancel-page.component').then((m) => m.CancelPageComponent),
      },
      // Checkout returns to /billing?payment=success; the query is kept.
      { path: 'billing', redirectTo: 'settings' },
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
