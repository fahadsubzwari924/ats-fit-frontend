import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { WEBSITE_LINKS } from '@core/constants/website-links.constants';

/**
 * Sign in, sign up, forgot and reset password: the task panel on the right,
 * and on the left what the step means (an example, never real data).
 * The panel comes first in the DOM, so phones and screen readers get the
 * form first.
 */
@Component({
  selector: 'app-auth-split-layout',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './auth-split-layout.component.html',
  styleUrl: './auth-split-layout.component.scss',
})
export class AuthSplitLayoutComponent {
  /** Accessible name of the left-hand side. */
  readonly showcaseLabel = input.required<string>();

  protected readonly websiteHome = WEBSITE_LINKS.HOME;
}
