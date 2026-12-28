import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, inject, signal } from '@angular/core';

export type Appearance = 'light' | 'dark' | 'system';

const STORAGE_KEY = 'tairly.appearance';
const DARK_QUERY = '(prefers-color-scheme: dark)';

/**
 * Light or dark, saved on this device. Light unless the user picks otherwise,
 * so nobody is switched to dark without choosing it.
 */
@Injectable({ providedIn: 'root' })
export class AppearanceService {
  private readonly document = inject(DOCUMENT);
  private readonly media = this.document.defaultView?.matchMedia?.(DARK_QUERY) ?? null;
  private readonly onSystemChange = () => this.apply();

  readonly appearance = signal<Appearance>(this.read());

  constructor() {
    this.media?.addEventListener('change', this.onSystemChange);
    inject(DestroyRef).onDestroy(() => this.media?.removeEventListener('change', this.onSystemChange));
    this.apply();
  }

  set(value: Appearance): void {
    this.appearance.set(value);
    try {
      localStorage.setItem(STORAGE_KEY, value);
    } catch {
      // Private mode: it still applies for this visit.
    }
    this.apply();
  }

  private read(): Appearance {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved === 'dark' || saved === 'system' ? saved : 'light';
    } catch {
      return 'light';
    }
  }

  private apply(): void {
    const value = this.appearance();
    const dark = value === 'dark' || (value === 'system' && !!this.media?.matches);
    this.document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  }
}
