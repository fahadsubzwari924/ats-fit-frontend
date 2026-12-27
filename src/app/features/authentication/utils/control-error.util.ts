import { AbstractControl } from '@angular/forms';

/**
 * The message to show under a field, or null. Errors appear once the person
 * has left the field (or tried to submit) and clear as soon as the value is valid.
 */
export function controlError(
  control: AbstractControl | null,
  messages: Partial<Record<string, string>>,
): string | null {
  if (!control || !control.touched || !control.errors) return null;
  for (const key of Object.keys(control.errors)) {
    if (key === 'server') return String(control.errors['server']);
    const message = messages[key];
    if (message) return message;
  }
  return null;
}

/** Marks every control touched and moves focus to the first invalid one. */
export function revealErrors(form: AbstractControl, host: HTMLElement): void {
  form.markAllAsTouched();
  // After the next render, when the fields carry aria-invalid.
  setTimeout(() => host.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
}
