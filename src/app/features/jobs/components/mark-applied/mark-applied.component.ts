import { ChangeDetectionStrategy, Component, computed, input, output, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective, IconComponent, PopoverComponent, PopoverTriggerDirective } from '@shared/design-system';
import { FOLLOW_UP_DAYS } from '../../constants/tailoring.constants';
import { addDays, shortDate, toDateInput } from '../../utils/relative-time.util';

export interface MarkAppliedChoice {
  appliedAt: Date;
  followUpDays: number | null;
}

/** "Mark applied" button with a small form: when you applied, and a follow-up reminder. */
@Component({
  selector: 'app-mark-applied',
  standalone: true,
  imports: [FormsModule, ButtonDirective, IconComponent, PopoverComponent, PopoverTriggerDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  styles: `
    .ma { display: flex; flex-direction: column; gap: var(--space-3); padding: var(--space-4); }
    .ma__title { margin: 0; font-weight: 600; }
    .ma__sub { margin: 0; font-size: 12px; line-height: 18px; color: var(--text-muted); }
    .ma__foot { display: flex; justify-content: flex-end; gap: var(--space-2); }
  `,
  template: `
    <app-popover label="Move to Applied" [width]="320" [align]="align()" [(open)]="open">
      <button appPopoverTrigger appButton type="button" [variant]="variant()" size="sm">{{ label() }}</button>
      <form appPopoverPanel class="ma" (ngSubmit)="submit()">
        <div>
          <p class="ma__title">Move to Applied</p>
          <p class="ma__sub">{{ jobLine() }}</p>
        </div>
        <div class="tl-field">
          <label class="tl-field__label" [for]="dateId">When did you apply?</label>
          <div class="tl-input tl-input--sm"><input class="tl-input__control" type="date" [id]="dateId" name="appliedOn" [max]="today" [ngModel]="appliedOn" (ngModelChange)="onDate($event)" required /></div>
          <p class="tl-field__hint">Change it if it was earlier.</p>
        </div>
        <div class="tl-check tl-check--md">
          <span class="tl-check__box">
            <input class="tl-check__input" type="checkbox" [id]="dateId + '-remind'" name="remind" [(ngModel)]="remind" />
            <span class="tl-check__mark" aria-hidden="true">
              <app-icon name="check" [size]="12" [strokeWidth]="3" class="tl-check__tick" />
            </span>
          </span>
          <span class="tl-check__text">
            <label class="tl-check__label" [for]="dateId + '-remind'">Remind me to follow up in {{ followUpDays }} days</label>
            <span class="tl-check__desc">{{ reminderLine() }}. Shows on Home and in your jobs.</span>
          </span>
        </div>
        <div class="ma__foot">
          <button appButton variant="ghost" size="sm" type="button" (click)="popover().close(true)">Cancel</button>
          <button appButton variant="primary" size="sm" type="submit" [disabled]="!appliedOn">Move to Applied</button>
        </div>
      </form>
    </app-popover>
  `,
})
export class MarkAppliedComponent {
  readonly jobLine = input('');
  readonly label = input('Mark applied');
  readonly variant = input<'primary' | 'secondary' | 'ghost'>('secondary');
  readonly align = input<'start' | 'end'>('end');
  readonly applied = output<MarkAppliedChoice>();

  protected readonly popover = viewChild.required(PopoverComponent);
  protected readonly open = signal(false);
  protected readonly today = toDateInput(new Date());
  protected readonly followUpDays = FOLLOW_UP_DAYS;
  protected readonly dateId = `ma-${Math.random().toString(36).slice(2, 8)}`;
  protected appliedOn = this.today;
  protected remind = true;
  private readonly appliedSignal = signal(this.today);

  protected readonly reminderLine = computed(() =>
    shortDate(addDays(fromDateInput(this.appliedSignal()), FOLLOW_UP_DAYS).toISOString()),
  );

  protected onDate(value: string): void {
    this.appliedOn = value;
    if (value) this.appliedSignal.set(value);
  }

  protected submit(): void {
    if (!this.appliedOn) return;
    this.applied.emit({ appliedAt: fromDateInput(this.appliedOn), followUpDays: this.remind ? FOLLOW_UP_DAYS : null });
    this.popover().close(true);
  }
}

/** A date input's value at local noon, so time zones never move the day. */
function fromDateInput(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day, 12);
}
