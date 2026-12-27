import { ChangeDetectionStrategy, Component, ElementRef, inject, OnInit, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize, take } from 'rxjs';
import { AppRoutes } from '@core/constants/app-routes.contant';
import { Messages } from '@core/enums/messages.enum';
import { AuthService } from '@features/authentication/services/auth.service';
import { AuthSessionService } from '@features/authentication/services/auth-session.service';
import { ApiErrorService, ApiFieldError } from '@shared/services/api-error.service';
import {
  AlertComponent,
  ButtonDirective,
  DividerComponent,
  FieldComponent,
  FieldControlDirective,
  IconComponent,
  PASSWORD_MIN_LENGTH,
  PasswordInputComponent,
  PasswordStrengthComponent,
} from '@shared/design-system';
import { AuthSplitLayoutComponent } from '../auth-split-layout/auth-split-layout.component';
import { SignupShowcaseComponent } from '../auth-showcase/signup-showcase.component';
import { GoogleAuthButtonComponent } from '../google-auth-button/google-auth-button.component';
import { AUTH_FIELD_ERRORS } from '../../constants/auth-copy.constants';
import { controlError, revealErrors } from '../../utils/control-error.util';
import { WEBSITE_LINKS } from '@core/constants/website-links.constants';

/**
 * New accounts: Google first, then email and one password. No name field
 * (we read it from the resume) and no confirm field (the strength meter and
 * show/hide do that job). Signing up accepts the Terms.
 */
@Component({
  selector: 'app-signup',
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
    PasswordStrengthComponent,
    AuthSplitLayoutComponent,
    SignupShowcaseComponent,
    GoogleAuthButtonComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './signup.component.html',
  styleUrl: '../../styles/auth-panel.scss',
})
export class SignupComponent implements OnInit {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly route = inject(ActivatedRoute);
  private readonly authService = inject(AuthService);
  private readonly authSession = inject(AuthSessionService);
  private readonly apiErrorService = inject(ApiErrorService);

  protected readonly routes = AppRoutes;
  protected readonly websiteLinks = WEBSITE_LINKS;
  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(PASSWORD_MIN_LENGTH)]],
  });
  protected readonly password = toSignal(this.form.controls.password.valueChanges, { initialValue: '' });
  protected readonly submitting = signal(false);
  protected readonly error = signal<string | null>(null);
  /** An invite link fixes the email to the invited address. */
  protected readonly emailLocked = signal(false);

  ngOnInit(): void {
    const invitedEmail = this.route.snapshot.queryParamMap.get('email');
    if (invitedEmail) {
      this.form.controls.email.setValue(invitedEmail);
      this.emailLocked.set(true);
    }
  }

  protected emailError(): string | null {
    return controlError(this.form.controls.email, {
      required: AUTH_FIELD_ERRORS.EMAIL_REQUIRED,
      email: AUTH_FIELD_ERRORS.EMAIL_INVALID,
    });
  }

  protected passwordError(): string | null {
    return controlError(this.form.controls.password, {
      required: AUTH_FIELD_ERRORS.NEW_PASSWORD_REQUIRED,
      minlength: AUTH_FIELD_ERRORS.NEW_PASSWORD_SHORT,
    });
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
      .signup(this.form.getRawValue())
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: (response) => {
          if (!this.authSession.start(response, this.route.snapshot)) this.error.set(Messages.SIGNUP_FAILED);
        },
        error: (err) => {
          const parsed = this.apiErrorService.parse(err, { defaultMessage: Messages.SIGNUP_FAILED });
          this.error.set(parsed.message);
          this.showServerFieldErrors(parsed.fieldErrors);
        },
      });
  }

  /** Puts a server message under its field; it clears on the next edit. */
  private showServerFieldErrors(fieldErrors: ApiFieldError[]): void {
    for (const { field, message } of fieldErrors) {
      const control = this.form.get(field);
      if (!control) continue;
      control.setErrors({ ...(control.errors ?? {}), server: message });
      control.markAsTouched();
      control.valueChanges.pipe(take(1)).subscribe(() => control.updateValueAndValidity({ emitEvent: false }));
    }
  }
}
