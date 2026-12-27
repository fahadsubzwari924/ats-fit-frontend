import {
  ChangeDetectionStrategy,
  Component,
  forwardRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { IconComponent } from '../icon/icon.component';
import { FieldControlDirective } from '../field/field-control.directive';
import { FIELD_CONTEXT } from '../field/field-context';
import { ControlSize } from '../button/button-variant.type';

/** Password box with show/hide and a Caps Lock note. Use inside `app-field`. */
@Component({
  selector: 'app-password-input',
  standalone: true,
  imports: [IconComponent, FieldControlDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => PasswordInputComponent), multi: true },
  ],
  host: { class: 'tl-password' },
  template: `
    <div
      [class]="'tl-input tl-input--' + size()"
      [class.tl-input--invalid]="invalid()"
      [class.tl-input--disabled]="disabled()"
    >
      <span class="tl-input__icon"><app-icon name="lock" /></span>
      <input
        appFieldControl
        class="tl-input__control"
        [type]="shown() ? 'text' : 'password'"
        [attr.autocomplete]="autocomplete()"
        spellcheck="false"
        autocapitalize="off"
        [value]="value()"
        [disabled]="disabled()"
        (input)="onInput($event)"
        (keydown)="checkCaps($event)"
        (keyup)="checkCaps($event)"
        (blur)="onBlur()"
      />
      <button
        type="button"
        class="tl-input__action"
        [attr.aria-label]="'Show password'"
        [attr.aria-pressed]="shown()"
        [title]="shown() ? 'Hide password' : 'Show password'"
        [disabled]="disabled()"
        (click)="shown.set(!shown())"
      >
        <app-icon [name]="shown() ? 'eye-off' : 'eye'" />
      </button>
    </div>
    @if (capsOn()) {
      <p class="tl-password__caps"><app-icon name="alert-triangle" [size]="14" />Caps Lock is on</p>
    }
  `,
})
export class PasswordInputComponent implements ControlValueAccessor {
  private readonly field = inject(FIELD_CONTEXT, { optional: true });

  readonly autocomplete = input<'current-password' | 'new-password'>('current-password');
  readonly size = input<ControlSize>('lg');

  protected readonly value = signal('');
  protected readonly shown = signal(false);
  protected readonly capsOn = signal(false);
  protected readonly disabled = signal(false);
  protected readonly invalid = () => this.field?.invalid() ?? false;

  private onChange: (value: string) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  writeValue(value: string | null): void {
    this.value.set(value ?? '');
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.disabled.set(disabled);
  }

  protected onInput(event: Event): void {
    const next = (event.target as HTMLInputElement).value;
    this.value.set(next);
    this.onChange(next);
  }

  protected checkCaps(event: KeyboardEvent): void {
    this.capsOn.set(event.getModifierState?.('CapsLock') ?? false);
  }

  protected onBlur(): void {
    this.capsOn.set(false);
    this.onTouched();
  }
}
