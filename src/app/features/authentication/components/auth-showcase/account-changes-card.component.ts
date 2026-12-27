import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { IconComponent } from '@shared/design-system';

export type ResetStage = 'checking' | 'form' | 'done' | 'unusable';

/** Reset password, left side: only the password changes; everything else stays. */
@Component({
  selector: 'app-account-changes-card',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './auth-showcase.scss',
  template: `
    <div class="tl-paper-caption">
      <span class="tl-paper-caption__title"><app-icon name="shield-check" />{{ caption() }}</span>
    </div>

    <article class="tl-paper" aria-label="Your Tairly account">
      <div class="tl-paper__head">
        <p class="email-subject">Your Tairly account</p>
        @if (emailHint()) {
          <p class="small tl-paper__muted">{{ emailHint() }}</p>
        }
      </div>
      <div class="tl-paper__body rows">
        <div class="tl-paper__row"><span>Password</span><span class="tl-paper__mark">{{ passwordRow() }}</span></div>
        @for (row of unchanged; track row.label) {
          <div class="tl-paper__row"><span>{{ row.label }}</span><span class="tl-paper__muted">{{ row.value }}</span></div>
        }
      </div>
    </article>
  `,
})
export class AccountChangesCardComponent {
  readonly stage = input<ResetStage>('checking');
  readonly emailHint = input('');

  protected readonly unchanged = [
    { label: 'Sign-in email', value: 'Stays the same' },
    { label: 'Your resume and numbers', value: 'Stay as they are' },
    { label: 'Tailored resumes and letters', value: 'Stay as they are' },
    { label: 'Applications', value: 'Stay as they are' },
    { label: 'Plan and credits', value: 'Stay the same' },
  ];

  protected readonly caption = computed(() => {
    switch (this.stage()) {
      case 'done':
        return 'Only your password changed';
      case 'unusable':
        return 'Nothing on your account changed';
      default:
        return 'Only your password changes';
    }
  });

  protected readonly passwordRow = computed(() => {
    switch (this.stage()) {
      case 'done':
        return 'Changed';
      case 'unusable':
        return 'Stays the same';
      default:
        return 'Changes to the new one';
    }
  });
}
