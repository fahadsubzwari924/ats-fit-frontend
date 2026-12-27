import { ChangeDetectionStrategy, Component, effect, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { IconComponent } from '@shared/design-system';
import {
  APP_PRIMARY_NAV,
  APP_SECONDARY_NAV,
  SIDEBAR_COLLAPSED_STORAGE_KEY,
} from '@root/layout/constants/app-nav.constants';
import { AppRoutes } from '@core/constants/app-routes.contant';

/** Primary navigation for desktop and tablet; collapses to a 56px icon rail. */
@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [NgTemplateOutlet, RouterLink, RouterLinkActive, IconComponent],
  templateUrl: './sidebar.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
})
export class SidebarComponent {
  protected readonly primaryItems = APP_PRIMARY_NAV;
  protected readonly secondaryItems = APP_SECONDARY_NAV;
  protected readonly homeRoute = AppRoutes.DASHBOARD;

  protected readonly collapsed = signal(this.readCollapsed());

  constructor() {
    effect(() => {
      try {
        localStorage.setItem(SIDEBAR_COLLAPSED_STORAGE_KEY, String(this.collapsed()));
      } catch {
        // Storage can be unavailable (private mode); the rail just won't be remembered.
      }
    });
  }

  protected toggle(): void {
    this.collapsed.update((value) => !value);
  }

  private readCollapsed(): boolean {
    try {
      return localStorage.getItem(SIDEBAR_COLLAPSED_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  }
}
