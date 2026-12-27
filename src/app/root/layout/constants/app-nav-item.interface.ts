import { TairlyIconName } from '@shared/design-system';

export interface AppNavItem {
  id: string;
  label: string;
  /** Shorter label for the phone bottom nav, when `label` is too long. */
  shortLabel?: string;
  icon: TairlyIconName;
  route: string;
}
