import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { IconComponent } from '@shared/design-system';
import { APP_PRIMARY_NAV, APP_SECONDARY_NAV } from '@root/layout/constants/app-nav.constants';

/** Phone navigation (under 768px); the shell hides it on wider screens. */
@Component({
  selector: 'app-bottom-nav',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <nav class="tl-bottomnav" aria-label="Primary">
      <ul class="tl-bottomnav__list">
        @for (item of items; track item.id) {
          <li class="tl-bottomnav__cell">
            <a
              class="tl-bottomnav__item"
              [routerLink]="item.route"
              routerLinkActive="tl-bottomnav__item--active"
              ariaCurrentWhenActive="page"
            >
              <span class="tl-bottomnav__icon"><app-icon [name]="item.icon" [size]="20" /></span>
              <span class="tl-bottomnav__label">{{ item.shortLabel ?? item.label }}</span>
            </a>
          </li>
        }
      </ul>
    </nav>
  `,
})
export class BottomNavComponent {
  protected readonly items = [...APP_PRIMARY_NAV, ...APP_SECONDARY_NAV];
}
