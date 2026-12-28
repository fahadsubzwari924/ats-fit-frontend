import { Injectable, signal } from '@angular/core';

export type ToastTone = 'neutral' | 'success' | 'error';

export interface ToastAction {
  label: string;
  run: () => void;
}

export interface Toast {
  id: number;
  tone: ToastTone;
  title: string;
  description?: string;
  action?: ToastAction;
}

const TOAST_MS = 6000;
const TOAST_WITH_ACTION_MS = 9000;

/** Short confirmations at the bottom of the screen, with an optional Undo. */
@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly toasts = signal<readonly Toast[]>([]);
  private nextId = 1;
  private readonly timers = new Map<number, ReturnType<typeof setTimeout>>();

  show(toast: Omit<Toast, 'id'>): number {
    const id = this.nextId++;
    this.toasts.update((list) => [...list.slice(-2), { ...toast, id }]);
    this.timers.set(id, setTimeout(() => this.dismiss(id), toast.action ? TOAST_WITH_ACTION_MS : TOAST_MS));
    return id;
  }

  success(title: string, description?: string, action?: ToastAction): number {
    return this.show({ tone: 'success', title, description, action });
  }

  error(title: string, description?: string): number {
    return this.show({ tone: 'error', title, description });
  }

  dismiss(id: number): void {
    clearTimeout(this.timers.get(id));
    this.timers.delete(id);
    this.toasts.update((list) => list.filter((toast) => toast.id !== id));
  }
}
