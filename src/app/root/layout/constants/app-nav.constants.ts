import { AppRoutes } from '@core/constants/app-routes.contant';
import { AppNavItem } from './app-nav-item.interface';

/**
 * Signed-in destinations. The design system's final set is Home, Jobs,
 * Applications, My resume and Settings; Jobs and My resume join when their
 * pages ship, and billing becomes a Settings tab.
 */
export const APP_PRIMARY_NAV: readonly AppNavItem[] = [
  { id: 'home', label: 'Home', icon: 'home', route: AppRoutes.DASHBOARD },
  { id: 'applications', label: 'Applications', icon: 'kanban', route: AppRoutes.APPLICATIONS },
];

export const APP_SECONDARY_NAV: readonly AppNavItem[] = [
  { id: 'billing', label: 'Plan and billing', shortLabel: 'Billing', icon: 'credit-card', route: AppRoutes.BILLING },
];

export const SIDEBAR_COLLAPSED_STORAGE_KEY = 'tairly.sidebar.collapsed';

/** Route `data` key that holds the page title shown in the top bar. */
export const ROUTE_TITLE_KEY = 'title';
