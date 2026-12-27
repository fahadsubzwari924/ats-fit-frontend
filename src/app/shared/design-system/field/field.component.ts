import { ChangeDetectionStrategy, Component, computed, forwardRef, input } from '@angular/core';
import { IconComponent } from '../icon/icon.component';
import { uniqueId } from '../util/unique-id.util';
import { FIELD_CONTEXT, FieldContext } from './field-context';

/**
 * Label, control, hint and error in one column. Put an element with
 * `appFieldControl` (or a control component that uses it) inside.
 *
 *   <app-field label="Email" [error]="emailError()">
 *     <div class="tl-input tl-input--lg"><input appFieldControl class="tl-input__control" /></div>
 *   </app-field>
 */
@Component({
  selector: 'app-field',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: FIELD_CONTEXT, useExisting: forwardRef(() => FieldComponent) }],
  host: {
    class: 'tl-field',
    '[class.tl-field--invalid]': 'invalid()',
    '[class.tl-field--disabled]': 'disabled()',
  },
  template: `
    <div class="tl-field__labelrow">
      <label class="tl-field__label" [attr.for]="controlId">
        {{ label() }}
        @if (optional()) {
          <span class="tl-field__optional"> (optional)</span>
        }
      </label>
      <ng-content select="[fieldAside]" />
    </div>
    <div class="tl-field__body">
      <ng-content />
      @if (error() || hint()) {
        <div class="tl-field__footer">
          <div class="tl-field__messages">
            @if (error()) {
              <p class="tl-field__error" [id]="errorId">
                <app-icon name="alert-circle" [size]="14" [strokeWidth]="2" />
                <span>{{ error() }}</span>
              </p>
            }
            @if (hint()) {
              <p class="tl-field__hint" [id]="hintId">{{ hint() }}</p>
            }
          </div>
        </div>
      }
    </div>
  `,
})
export class FieldComponent implements FieldContext {
  readonly label = input.required<string>();
  readonly hint = input<string>('');
  /** Shown under the control; empty means valid. */
  readonly error = input<string | null>(null);
  readonly optional = input(false);
  readonly disabled = input(false);

  readonly controlId = uniqueId('tl-field');
  protected readonly hintId = `${this.controlId}-hint`;
  protected readonly errorId = `${this.controlId}-error`;

  readonly invalid = computed(() => !!this.error());
  readonly describedBy = computed(() => {
    const ids = [this.error() ? this.errorId : '', this.hint() ? this.hintId : ''].filter(Boolean);
    return ids.length ? ids.join(' ') : null;
  });
}
