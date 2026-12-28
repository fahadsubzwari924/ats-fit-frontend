import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { IconComponent, PopoverComponent, PopoverTriggerDirective } from '@shared/design-system';

/** "Nothing invented": what tailoring never does (design system `TrustBadge`). */
@Component({
  selector: 'app-trust-badge',
  standalone: true,
  imports: [IconComponent, PopoverComponent, PopoverTriggerDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  styles: `
    .tb { display: flex; flex-direction: column; gap: var(--space-2); padding: var(--space-4); font-size: 13px; line-height: 20px; }
    .tb p { margin: 0; }
    .tb li { display: flex; gap: var(--space-2); align-items: flex-start; }
  `,
  template: `
    <app-popover class="tl-trust-wrap" label="Nothing invented" [width]="300" [align]="align()">
      <button appPopoverTrigger type="button" [class]="'tl-trust tl-trust--' + size()">
        <app-icon name="shield-check" [size]="size() === 'sm' ? 14 : 16" [strokeWidth]="2" />Nothing invented
      </button>
      <div appPopoverPanel class="tb">
        <p>Every number comes from your resume or your answers. We never add tools you haven’t used.</p>
        <ul class="tl-trust__list">
          <li><app-icon name="check" [size]="14" [strokeWidth]="2" />Numbers: only from your resume or your answers</li>
          <li><app-icon name="check" [size]="14" [strokeWidth]="2" />Tools and skills: only ones you’ve used</li>
          <li><app-icon name="check" [size]="14" [strokeWidth]="2" />Every change is shown, so you can review it</li>
        </ul>
      </div>
    </app-popover>
  `,
})
export class TrustBadgeComponent {
  readonly size = input<'sm' | 'md'>('sm');
  readonly align = input<'start' | 'end'>('start');
}
