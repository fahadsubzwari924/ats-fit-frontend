import { ChangeDetectionStrategy, Component, ElementRef, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { AppRoutes } from '@core/constants/app-routes.contant';
import { AuthService } from '@features/authentication/services/auth.service';
import {
  AlertComponent,
  ButtonDirective,
  ContextHelpComponent,
  DividerComponent,
  FieldComponent,
  FieldControlDirective,
  IconComponent,
} from '@shared/design-system';
import { AuthSplitLayoutComponent } from '../auth-split-layout/auth-split-layout.component';
import { GoogleAuthButtonComponent } from '../google-auth-button/google-auth-button.component';
import { ResetEmailPreviewComponent } from '../auth-showcase/reset-email-preview.component';
import { AUTH_EMAIL_STATE_KEY, AUTH_FIELD_ERRORS, RESET_LINK } from '../../constants/auth-copy.constants';
import { controlError, revealErrors } from '../../utils/control-error.util';

type ForgotStage = 'ask' | 'sent';

/**
 * Ask for a reset link. The reply never says whether an account exists, and
 * the backend sends at most 3 links per 15 minutes (only the newest works).
 */
@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [
    RouterLink,
    ReactiveFormsModule,
    AlertComponent,
    ButtonDirective,
    ContextHelpComponent,
    DividerComponent,
    FieldComponent,
    FieldControlDirective,
    IconComponent,
    AuthSplitLayoutComponent,
    GoogleAuthButtonComponent,
    ResetEmailPreviewComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './forgot-password.component.html',
  styleUrl: '../../styles/auth-panel.scss',
})
export class ForgotPasswordComponent {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly authService = inject(AuthService);

  protected readonly routes = AppRoutes;
  protected readonly resetLink = RESET_LINK;
  protected readonly form = inject(NonNullableFormBuilder).group({
    email: [this.carriedEmail(), [Validators.required, Validators.email]],
  });
  protected readonly stage = signal<ForgotStage>('ask');
  protected readonly sentTo = signal('');
  protected readonly sending = signal(false);
  protected readonly failed = signal(false);
  /** Links asked for from this page; the backend caps it at 3 per window. */
  protected readonly linksSent = signal(0);

  protected emailError(): string | null {
    return controlError(this.form.controls.email, {
      required: AUTH_FIELD_ERRORS.EMAIL_REQUIRED,
      email: AUTH_FIELD_ERRORS.EMAIL_INVALID,
    });
  }

  protected send(): void {
    if (this.sending()) return;
    if (this.form.invalid) {
      revealErrors(this.form, this.host.nativeElement);
      return;
    }
    const email = this.form.controls.email.value.trim();
    this.failed.set(false);
    this.sending.set(true);
    this.authService
      .forgotPassword(email)
      .pipe(finalize(() => this.sending.set(false)))
      .subscribe({
        next: () => {
          this.sentTo.set(email);
          this.linksSent.update((count) => count + 1);
          this.stage.set('sent');
        },
        error: () => this.failed.set(true),
      });
  }

  protected useAnotherEmail(): void {
    this.stage.set('ask');
    this.linksSent.set(0);
    this.failed.set(false);
    setTimeout(() => this.host.nativeElement.querySelector<HTMLInputElement>('input[type="email"]')?.focus());
  }

  /** Sign in passes what was typed through router state, never the URL. */
  private carriedEmail(): string {
    const state = inject(Router).getCurrentNavigation()?.extras.state ?? history.state;
    const email = (state as Record<string, unknown> | null)?.[AUTH_EMAIL_STATE_KEY];
    return typeof email === 'string' ? email : '';
  }
}
