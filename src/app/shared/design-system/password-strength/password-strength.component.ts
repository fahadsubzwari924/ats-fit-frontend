import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { IconComponent } from '../icon/icon.component';
import { PASSWORD_RULES } from './password-rules.constants';

type StrengthLevel = 'empty' | 'weak' | 'okay' | 'strong';

const LEVEL_WORD: Record<StrengthLevel, string> = {
  empty: 'Use 8 or more characters',
  weak: 'Weak password',
  okay: 'Almost there',
  strong: 'Strong password',
};

/** Live rules and a 3-step meter under a new-password field. */
@Component({
  selector: 'app-password-strength',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': "'tl-pwstr tl-pwstr--' + level()" },
  template: `
    <div class="tl-pwstr__bar" aria-hidden="true">
      @for (segment of segments; track segment) {
        <span class="tl-pwstr__seg" [class.is-on]="value().length > 0 && segment < litSegments()"></span>
      }
    </div>
    <p class="tl-pwstr__word" aria-live="polite">{{ word() }}</p>
    <ul class="tl-pwstr__rules">
      @for (rule of rules(); track rule.id) {
        <li [class.is-met]="rule.met">
          <app-icon [name]="rule.met ? 'check-circle' : 'circle'" [size]="14" />
          <span>{{ rule.label }}</span>
          <span class="tl-sr-only">{{ rule.met ? ' (done)' : ' (not yet)' }}</span>
        </li>
      }
    </ul>
  `,
})
export class PasswordStrengthComponent {
  readonly value = input('');

  protected readonly segments = [0, 1, 2];
  protected readonly rules = computed(() =>
    PASSWORD_RULES.map((rule) => ({ ...rule, met: rule.test(this.value()) })),
  );
  private readonly score = computed(() => this.rules().filter((rule) => rule.met).length);
  protected readonly litSegments = computed(() => Math.max(this.score(), 1));
  protected readonly level = computed<StrengthLevel>(() => {
    if (!this.value()) return 'empty';
    const score = this.score();
    return score <= 1 ? 'weak' : score === 2 ? 'okay' : 'strong';
  });
  protected readonly word = computed(() => LEVEL_WORD[this.level()]);
}
