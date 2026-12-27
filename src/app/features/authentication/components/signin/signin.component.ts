import { ChangeDetectionStrategy, Component, ElementRef, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { AppRoutes } from '@core/constants/app-routes.contant';
import { Messages } from '@core/enums/messages.enum';
import { AuthService } from '@features/authentication/services/auth.service';
import { AuthSessionService } from '@features/authentication/services/auth-session.service';
import { ApiErrorService } from '@shared/services/api-error.service';
import {
  AlertComponent,
  ButtonDirective,
  DividerComponent,
  FieldComponent,
  FieldControlDirective,
  IconComponent,
  PasswordInputComponent,
} from '@shared/design-system';
import { AuthSplitLayoutComponent } from '../auth-split-layout/auth-split-layout.component';
import { SigninShowcaseComponent } from '../auth-showcase/signin-showcase.component';
import { GoogleAuthButtonComponent } from '../google-auth-button/google-auth-button.component';
import { AUTH_EMAIL_STATE_KEY, AUTH_FIELD_ERRORS } from '../../constants/auth-copy.constants';
import { controlError, revealErrors } from '../../utils/control-error.util';

/** Returning users: Google or email and password, straight to Home. */
@Component({
  selector: 'app-signin',
  standalone: true,
  imports: [
    RouterLink,
    ReactiveFormsModule,
    AlertComponent,
    ButtonDirective,
    DividerComponent,
    FieldComponent,
    FieldControlDirective,
    IconComponent,
    PasswordInputComponent,
    AuthSplitLayoutComponent,
    SigninShowcaseComponent,
    GoogleAuthButtonComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './signin.component.html',
  styleUrl: '../../styles/auth-panel.scss',
})
export class SigninComponent {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly route = inject(ActivatedRoute);
  private readonly authService = inject(AuthService);
  private readonly authSession = inject(AuthSessionService);
  private readonly apiErrorService = inject(ApiErrorService);

  protected readonly routes = AppRoutes;
  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });
  protected readonly submitting = signal(false);
  protected readonly error = signal<string | null>(null);

  protected emailError(): string | null {
    return controlError(this.form.controls.email, {
      required: AUTH_FIELD_ERRORS.EMAIL_REQUIRED,
      email: AUTH_FIELD_ERRORS.EMAIL_INVALID,
    });
  }

  protected passwordError(): string | null {
    return controlError(this.form.controls.password, { required: AUTH_FIELD_ERRORS.PASSWORD_REQUIRED });
  }

  /** Carries what they typed to Forgot password without putting it in the URL. */
  protected forgotState(): Record<string, string> {
    return { [AUTH_EMAIL_STATE_KEY]: this.form.controls.email.value.trim() };
  }

  protected submit(): void {
    if (this.submitting()) return;
    if (this.form.invalid) {
      revealErrors(this.form, this.host.nativeElement);
      return;
    }
    this.error.set(null);
    this.submitting.set(true);
    this.authService
      .login(this.form.getRawValue())
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: (response) => {
          if (!this.authSession.start(response, this.route.snapshot)) this.error.set(Messages.LOGIN_FAILED);
        },
        error: (err) => {
          this.error.set(this.apiErrorService.parse(err, { defaultMessage: Messages.LOGIN_FAILED }).message);
        },
      });
  }
}
