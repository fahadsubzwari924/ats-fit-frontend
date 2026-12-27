import { InjectionToken, Signal } from '@angular/core';

/** What a `FieldComponent` shares with the control inside it. */
export interface FieldContext {
  readonly controlId: string;
  /** Space-separated ids of the hint and error, for `aria-describedby`. */
  readonly describedBy: Signal<string | null>;
  readonly invalid: Signal<boolean>;
}

export const FIELD_CONTEXT = new InjectionToken<FieldContext>('FIELD_CONTEXT');
