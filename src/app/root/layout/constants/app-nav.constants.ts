import { AppRoutes } from '@core/constants/app-routes.contant';
import { AppNavItem } from './app-nav-item.interface';

/**
 * Signed-in destinations. Jobs and applications are one list; billing becomes
 * a Settings tab.
 */
export const APP_PRIMARY_NAV: readonly AppNavItem[] = [
  { id: 'home', label: 'Home', icon: 'home', route: AppRoutes.DASHBOARD },
  { id: 'jobs', label: 'Jobs', icon: 'briefcase', route: AppRoutes.JOBS },
  { id: 'resume', label: 'My resume', shortLabel: 'Resume', icon: 'file-text', route: AppRoutes.MY_RESUME },
];

export const APP_SECONDARY_NAV: readonly AppNavItem[] = [
  { id: 'settings', label: 'Settings', icon: 'settings', route: AppRoutes.SETTINGS },
];

export const SIDEBAR_COLLAPSED_STORAGE_KEY = 'tairly.sidebar.collapsed';

/** Route `data` key that holds the page title shown in the top bar. */
export const ROUTE_TITLE_KEY = 'title';
