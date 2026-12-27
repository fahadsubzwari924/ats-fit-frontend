import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { AccountMenuComponent } from '../account-menu/account-menu.component';
import { CreditsInlineComponent } from '../credits-inline/credits-inline.component';

/** Page title on the left; usage and the account menu on the right. */
@Component({
  selector: 'app-top-bar',
  standalone: true,
  imports: [AccountMenuComponent, CreditsInlineComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <header class="tl-topbar">
      <div class="tl-topbar__start">
        <span class="tl-topbar__title">{{ title() }}</span>
      </div>
      <div class="tl-topbar__end">
        <app-credits-inline />
        <app-account-menu />
      </div>
    </header>
  `,
})
export class TopBarComponent {
  readonly title = input('');
}
