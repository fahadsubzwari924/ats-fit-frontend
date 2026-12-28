import { TairlyIconName } from '../icon/tairly-icons.constants';

export type MenuTone = 'neutral' | 'info' | 'progress' | 'success' | 'warning' | 'danger' | 'muted' | 'primary';

export interface MenuAction {
  kind?: 'item';
  id: string;
  label: string;
  icon?: TairlyIconName;
  tone?: MenuTone;
  description?: string;
  /** Set for radio-style items; true marks the current choice. */
  checked?: boolean;
  danger?: boolean;
  disabled?: boolean;
}

export interface MenuSeparator {
  kind: 'separator';
}

export interface MenuGroup {
  kind: 'group';
  label: string;
  items: MenuAction[];
}

export type MenuEntry = MenuAction | MenuSeparator | MenuGroup;
