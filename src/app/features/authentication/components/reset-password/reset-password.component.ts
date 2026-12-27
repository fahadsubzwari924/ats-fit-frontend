import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { AppRoutes } from '@core/constants/app-routes.contant';
import { AuthService } from '@features/authentication/services/auth.service';
import {
  AlertComponent,
  ButtonDirective,
  ContextHelpComponent,
  FieldComponent,
  IconComponent,
  PASSWORD_MIN_LENGTH,
  PasswordInputComponent,
  PasswordStrengthComponent,
  SpinnerComponent,
} from '@shared/design-system';
import { AuthSplitLayoutComponent } from '../auth-split-layout/auth-split-layout.component';
import { AccountChangesCardComponent, ResetStage } from '../auth-showcase/account-changes-card.component';
import { AUTH_FIELD_ERRORS, RESET_LINK } from '../../constants/auth-copy.constants';
import { controlError, revealErrors } from '../../utils/control-error.util';

/** The checking step can also fail on our side; that is not an expired link. */
type ResetView = ResetStage | 'offline';

/**
 * Opened from the reset email. Checks the link first, then one new password
 * (strength meter and show/hide instead of a confirm field). Works the same
 * whether or not someone is signed in, and never redirects on a timer.
 */
@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [
    RouterLink,
    ReactiveFormsModule,
    AlertComponent,
    ButtonDirective,
    ContextHelpComponent,
    FieldComponent,
    IconComponent,
    PasswordInputComponent,
    PasswordStrengthComponent,
    SpinnerComponent,
    AuthSplitLayoutComponent,
    AccountChangesCardComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './reset-password.component.html',
  styleUrl: '../../styles/auth-panel.scss',
})
export class ResetPasswordComponent implements OnInit {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly route = inject(ActivatedRoute);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly routes = AppRoutes;
  protected readonly resetLink = RESET_LINK;
  protected readonly form = inject(NonNullableFormBuilder).group({
    newPassword: ['', [Validators.required, Validators.minLength(PASSWORD_MIN_LENGTH)]],
  });
  protected readonly password = toSignal(this.form.controls.newPassword.valueChanges, { initialValue: '' });
  protected readonly view = signal<ResetView>('checking');
  protected readonly emailHint = signal('');
  protected readonly saving = signal(false);
  protected readonly saveFailed = signal(false);

  private token: string | null = null;

  ngOnInit(): void {
    this.token = this.route.snapshot.queryParamMap.get('token');
    this.checkLink();
  }

  protected showcaseStage(): ResetStage {
    const view = this.view();
    return view === 'offline' ? 'checking' : view;
  }

  protected passwordError(): string | null {
    return controlError(this.form.controls.newPassword, {
      required: AUTH_FIELD_ERRORS.NEW_PASSWORD_REQUIRED,
      minlength: AUTH_FIELD_ERRORS.NEW_PASSWORD_SHORT,
    });
  }

  protected checkLink(): void {
    if (!this.token) {
      this.view.set('unusable');
      return;
    }
    this.view.set('checking');
    this.authService
      .validateResetToken(this.token)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.emailHint.set(result.emailHint ?? '');
          this.view.set(result.valid ? 'form' : 'unusable');
        },
        error: (err: unknown) => this.view.set(this.isClientError(err) ? 'unusable' : 'offline'),
      });
  }

  protected save(): void {
    if (this.saving() || !this.token) return;
    if (this.form.invalid) {
      revealErrors(this.form, this.host.nativeElement);
      return;
    }
    this.saveFailed.set(false);
    this.saving.set(true);
    this.authService
      .resetPassword(this.token, this.form.controls.newPassword.value)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => this.view.set('done'),
        // A link that stopped working while the page was open is "unusable";
        // anything else leaves the old password in place and lets them retry.
        error: (err: unknown) => (this.isClientError(err) ? this.view.set('unusable') : this.saveFailed.set(true)),
      });
  }

  /** 4xx means the server read the link and refused it; 0 or 5xx is on the way there. */
  private isClientError(err: unknown): boolean {
    return err instanceof HttpErrorResponse && err.status >= 400 && err.status < 500;
  }
}
