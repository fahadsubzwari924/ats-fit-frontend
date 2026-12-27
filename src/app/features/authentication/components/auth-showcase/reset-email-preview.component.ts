import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { IconComponent } from '@shared/design-system';
import { RESET_LINK } from '../../constants/auth-copy.constants';

/** Forgot password, left side: what the reset email looks like. Not clickable. */
@Component({
  selector: 'app-reset-email-preview',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './auth-showcase.scss',
  template: `
    <div class="tl-paper-caption">
      <span class="tl-paper-caption__title">
        <app-icon name="mail" />
        {{ sent() ? 'Look for an email like this' : 'What happens next: you get an email like this' }}
      </span>
      <span>Example</span>
    </div>

    <article class="tl-paper" aria-label="Example reset email">
      <div class="tl-paper__head">
        <p class="email-subject">Choose a new password</p>
        <p class="small tl-paper__muted">From Tairly</p>
        <p class="small tl-paper__muted wrap">To <span class="tl-paper__mark">{{ to() || 'your email' }}</span></p>
      </div>
      <div class="tl-paper__body">
        <p>Hi,</p>
        <p>You asked for a new password for Tairly. Use this button to choose one.</p>
        <span class="tl-paper__fake-button" aria-hidden="true">Choose a new password</span>
        <p class="tl-paper__muted">It works once, for {{ lifetime }}.</p>
        <p class="tl-paper__muted">Didn't ask for this? You can ignore this email. Your password stays the same.</p>
      </div>
    </article>
  `,
})
export class ResetEmailPreviewComponent {
  readonly to = input('');
  readonly sent = input(false);

  protected readonly lifetime = RESET_LINK.LIFETIME_LABEL;
}
