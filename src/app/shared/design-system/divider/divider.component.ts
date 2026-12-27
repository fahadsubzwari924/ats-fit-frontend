import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** A hairline rule, optionally with a short label such as "or". */
@Component({
  selector: 'app-divider',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': "label() ? 'tl-divider tl-divider--labeled' : 'tl-divider'",
    role: 'separator',
  },
  template: `
    @if (label()) {
      <span class="tl-divider__line" aria-hidden="true"></span>
      <span class="tl-divider__label">{{ label() }}</span>
      <span class="tl-divider__line" aria-hidden="true"></span>
    }
  `,
})
export class DividerComponent {
  readonly label = input('');
}
