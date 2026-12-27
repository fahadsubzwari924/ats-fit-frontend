import { Directive, inject } from '@angular/core';
import { FIELD_CONTEXT } from './field-context';

/** Ties a native control to its `app-field`: id, description and invalid state. */
@Directive({
  selector: '[appFieldControl]',
  standalone: true,
  host: {
    '[id]': 'field.controlId',
    '[attr.aria-describedby]': 'field.describedBy()',
    '[attr.aria-invalid]': 'field.invalid() || null',
  },
})
export class FieldControlDirective {
  protected readonly field = inject(FIELD_CONTEXT);
}
