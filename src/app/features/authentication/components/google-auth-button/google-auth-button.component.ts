import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  NgZone,
  signal,
  viewChild,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { finalize } from 'rxjs';
import { environment } from '@env/environment';
import { AuthService } from '@features/authentication/services/auth.service';
import { AuthSessionService } from '@features/authentication/services/auth-session.service';
import { ApiErrorService } from '@shared/services/api-error.service';
import { AlertComponent, SpinnerComponent } from '@shared/design-system';

/** Minimal typings for Google Identity Services (script loaded in index.html). */
interface GoogleCredentialResponse {
  credential: string;
}
interface GoogleAccountsId {
  initialize: (cfg: { client_id: string; callback: (response: GoogleCredentialResponse) => void }) => void;
  renderButton: (el: HTMLElement, opts: Record<string, string | number>) => void;
}
declare global {
  interface Window {
    google?: { accounts?: { id?: GoogleAccountsId } };
  }
}

/** Google's button must stay Google's (brand rules); we size it to the panel. */
const GOOGLE_BUTTON_MAX_WIDTH = 400;
const SCRIPT_WAIT_MS = 100;
const SCRIPT_WAIT_TRIES = 50;
const GOOGLE_FAILED_MESSAGE = 'Try again, or use your email.';

/**
 * "Continue with Google". Signs in or creates the account, then goes where the
 * person was headed, exactly like the email form.
 */
@Component({
  selector: 'app-google-auth-button',
  standalone: true,
  imports: [AlertComponent, SpinnerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './google-auth-button.component.html',
  styleUrl: './google-auth-button.component.scss',
})
export class GoogleAuthButtonComponent implements AfterViewInit {
  private readonly zone = inject(NgZone);
  private readonly route = inject(ActivatedRoute);
  private readonly authService = inject(AuthService);
  private readonly authSession = inject(AuthSessionService);
  private readonly apiErrorService = inject(ApiErrorService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly slot = viewChild.required<ElementRef<HTMLElement>>('slot');

  protected readonly completing = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly loadFailed = signal(false);

  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.destroyRef.onDestroy(() => {
      if (this.timer) clearTimeout(this.timer);
    });
  }

  ngAfterViewInit(): void {
    this.renderWhenReady(SCRIPT_WAIT_TRIES);
  }

  private renderWhenReady(triesLeft: number): void {
    const gis = window.google?.accounts?.id;
    if (gis) {
      this.render(gis);
      return;
    }
    if (triesLeft <= 0) {
      this.loadFailed.set(true);
      return;
    }
    this.timer = setTimeout(() => this.renderWhenReady(triesLeft - 1), SCRIPT_WAIT_MS);
  }

  private render(gis: GoogleAccountsId): void {
    const slot = this.slot().nativeElement;
    gis.initialize({
      client_id: environment.googleClientId,
      callback: (response) => this.zone.run(() => this.exchange(response)),
    });
    gis.renderButton(slot, {
      theme: 'outline',
      size: 'large',
      shape: 'rectangular',
      text: 'continue_with',
      logo_alignment: 'center',
      width: Math.min(slot.clientWidth || GOOGLE_BUTTON_MAX_WIDTH, GOOGLE_BUTTON_MAX_WIDTH),
    });
  }

  private exchange(googleResponse: GoogleCredentialResponse): void {
    const token = googleResponse.credential;
    if (!token) return;
    this.error.set(null);
    this.completing.set(true);
    this.authService
      .googleAuth({ token })
      .pipe(finalize(() => this.completing.set(false)))
      .subscribe({
        next: (response) => {
          if (!this.authSession.start(response, this.route.snapshot)) {
            this.error.set(GOOGLE_FAILED_MESSAGE);
          }
        },
        error: (err) => {
          this.error.set(
            this.apiErrorService.parse(err, { defaultMessage: GOOGLE_FAILED_MESSAGE }).message,
          );
        },
      });
  }
}
