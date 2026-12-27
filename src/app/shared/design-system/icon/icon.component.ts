import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TAIRLY_ICONS, TairlyIconName } from './tairly-icons.constants';
import { IconPart } from './icon-part.interface';

/**
 * Draws one Tairly (Lucide) icon. Decorative by default; pass `label` when the
 * icon carries meaning on its own.
 */
@Component({
  selector: 'app-icon',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <svg
      class="tl-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-linecap="round"
      stroke-linejoin="round"
      focusable="false"
      [attr.width]="size()"
      [attr.height]="size()"
      [attr.stroke-width]="strokeWidth()"
      [attr.role]="label() ? 'img' : null"
      [attr.aria-label]="label() || null"
      [attr.aria-hidden]="label() ? null : 'true'"
    >
      @for (part of parts(); track $index) {
        @switch (part.kind) {
          @case ('path') { <path [attr.d]="part.d" /> }
          @case ('circle') { <circle [attr.cx]="part.values[0]" [attr.cy]="part.values[1]" [attr.r]="part.values[2]" /> }
          @case ('rect') {
            <rect [attr.x]="part.values[0]" [attr.y]="part.values[1]" [attr.width]="part.values[2]" [attr.height]="part.values[3]" [attr.rx]="part.values[4]" />
          }
        }
      }
    </svg>
  `,
})
export class IconComponent {
  readonly name = input.required<TairlyIconName>();
  /** 16 in dense UI, 20 in navigation, 24 at most. */
  readonly size = input(16);
  readonly strokeWidth = input(1.75);
  readonly label = input<string>('');

  protected readonly parts = computed<IconPart[]>(() =>
    (TAIRLY_ICONS[this.name()] ?? TAIRLY_ICONS['circle-dashed']).map((raw) => {
      const value = raw.slice(2);
      if (raw[0] === 'p') return { kind: 'path', d: value, values: [] };
      const values = value.split(',').map(Number);
      return { kind: raw[0] === 'c' ? 'circle' : 'rect', d: '', values };
    }),
  );
}
