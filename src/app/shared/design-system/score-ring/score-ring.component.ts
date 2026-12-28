import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { IconComponent } from '../icon/icon.component';
import { TairlyIconName } from '../icon/tairly-icons.constants';
import { scoreBandOf } from './score-band.util';

export type ScoreRingSize = 'sm' | 'md' | 'lg';

const RING: Record<ScoreRingSize, { px: number; stroke: number }> = {
  sm: { px: 44, stroke: 4 },
  md: { px: 112, stroke: 8 },
  lg: { px: 184, stroke: 11 },
};

/**
 * Match score or fit ring (design system `MatchScoreRing`, `.tl-score`).
 * Bands: Strong 80+, Good 65+, Fair 45+, Low. A previous value shows as a
 * thin inner ring and a "+N points from X" line.
 */
@Component({
  selector: 'app-score-ring',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <div
      role="img"
      [attr.aria-label]="ariaLabel()"
      [attr.aria-busy]="loading() || null"
      [class]="classes()"
    >
      <div class="tl-score__dial" [style.width.px]="cfg().px" [style.height.px]="cfg().px">
        <svg class="tl-score__svg" viewBox="0 0 100 100" [attr.width]="cfg().px" [attr.height]="cfg().px" aria-hidden="true" focusable="false">
          <circle
            class="tl-score__track"
            [class.tl-score__track--empty]="empty()"
            cx="50" cy="50" [attr.r]="geo().r" [attr.stroke-width]="geo().sw" pathLength="100"
            [attr.stroke-dasharray]="empty() ? '1.2 2' : null"
          />
          @if (showGhost()) {
            <circle class="tl-score__ghost-track" cx="50" cy="50" [attr.r]="geo().gr" [attr.stroke-width]="geo().gsw" />
            @if (previousValue()! > 0) {
              <circle
                class="tl-score__ghost" cx="50" cy="50" [attr.r]="geo().gr" [attr.stroke-width]="geo().gsw"
                pathLength="100" [attr.stroke-dasharray]="previousValue() + ' 100'" transform="rotate(-90 50 50)"
              />
            }
          }
          @if (loading()) {
            <circle class="tl-score__spin" cx="50" cy="50" [attr.r]="geo().r" [attr.stroke-width]="geo().sw" pathLength="100" stroke-dasharray="22 100" />
          } @else if (shown() > 0) {
            <circle
              class="tl-score__arc" cx="50" cy="50" [attr.r]="geo().r" [attr.stroke-width]="geo().sw"
              pathLength="100" [attr.stroke-dasharray]="shown() + ' 100'" transform="rotate(-90 50 50)"
            />
          }
        </svg>
        <div class="tl-score__center" aria-hidden="true">
          <span class="tl-score__num tl-num">{{ loading() || empty() ? '–' : shown() }}</span>
          @if (size() === 'lg') {
            <span class="tl-score__of">{{ loading() ? 'Scoring' : 'of 100' }}</span>
          }
        </div>
      </div>
      @if (showLabel()) {
        <div class="tl-score__meta" aria-hidden="true">
          @if (caption()) {
            <span class="tl-score__caption">{{ caption() }}</span>
          }
          @if (loading()) {
            <span class="tl-score__band tl-score__band--muted">Checking your fit</span>
          } @else if (empty()) {
            <span class="tl-score__band tl-score__band--muted">No score yet</span>
          } @else {
            <span class="tl-score__band">
              <app-icon [name]="bandIcon()" [size]="size() === 'sm' ? 14 : 16" [strokeWidth]="2" />
              {{ bandText() }}
            </span>
          }
          @if (delta() !== null && !loading()) {
            <span class="tl-score__delta" [class.tl-score__delta--up]="delta()! > 0" [class.tl-score__delta--down]="delta()! < 0">
              @if (delta() !== 0) {
                <app-icon [name]="delta()! > 0 ? 'arrow-up' : 'arrow-down'" [size]="14" [strokeWidth]="2" />
              }
              <span class="tl-num">{{ deltaText() }}</span>
              <span class="tl-score__from tl-num">from {{ previousValue() }}</span>
            </span>
          }
        </div>
      }
    </div>
  `,
})
export class ScoreRingComponent {
  readonly value = input<number | null | undefined>(null);
  readonly previous = input<number | null | undefined>(null);
  readonly size = input<ScoreRingSize>('md');
  /** `fit` for the fit check, `match` for keyword coverage. */
  readonly kind = input<'fit' | 'match'>('match');
  readonly loading = input(false);
  readonly showLabel = input(true);
  readonly caption = input('');
  /** Overrides the band text, e.g. the server's band label. */
  readonly bandLabel = input('');
  readonly label = input('');

  protected readonly cfg = computed(() => RING[this.size()]);
  protected readonly shown = computed(() => clamp(this.value()) ?? 0);
  protected readonly previousValue = computed(() => clamp(this.previous()));
  protected readonly empty = computed(() => !this.loading() && clamp(this.value()) === null);
  protected readonly band = computed(() => scoreBandOf(this.shown()));
  protected readonly bandIcon = computed<TairlyIconName>(() => this.band().icon);
  protected readonly bandText = computed(
    () => this.bandLabel() || `${this.band().label} ${this.kind() === 'fit' ? 'fit' : 'match'}`,
  );
  protected readonly delta = computed(() => {
    const value = clamp(this.value());
    const previous = this.previousValue();
    return value === null || previous === null ? null : value - previous;
  });
  protected readonly deltaText = computed(() => {
    const delta = this.delta() ?? 0;
    if (delta === 0) return 'No change';
    const size = Math.abs(delta);
    return `${delta > 0 ? '+' : '−'}${size} ${size === 1 ? 'point' : 'points'}`;
  });
  protected readonly showGhost = computed(
    () => this.previousValue() !== null && this.size() !== 'sm' && !this.loading(),
  );
  protected readonly geo = computed(() => {
    const { px, stroke } = this.cfg();
    const sw = (stroke * 100) / px;
    const r = 50 - sw / 2;
    const gsw = sw * 0.42;
    return { sw, r, gsw, gr: r - sw / 2 - sw * 0.5 - gsw / 2 };
  });
  protected readonly classes = computed(() => {
    const layout = this.size() === 'sm' ? 'inline' : 'stacked';
    return [
      'tl-score',
      `tl-score--${this.size()}`,
      `tl-score--${layout}`,
      this.empty() || this.loading() ? '' : `tl-score--${this.band().key}`,
      this.loading() ? 'tl-score--loading' : '',
      this.empty() ? 'tl-score--empty' : '',
    ].join(' ');
  });
  protected readonly ariaLabel = computed(() => {
    if (this.label()) return this.label();
    if (this.loading()) return 'Calculating score';
    if (this.empty()) return 'No score yet';
    const noun = this.kind() === 'fit' ? 'Fit' : 'Match score';
    let text = `${noun} ${this.shown()} out of 100. ${this.bandText()}.`;
    const delta = this.delta();
    if (delta !== null) {
      text += delta === 0 ? ` No change from ${this.previousValue()}.` : ` ${delta > 0 ? 'Up' : 'Down'} ${this.deltaText().slice(1)} from ${this.previousValue()}.`;
    }
    return text;
  });
}

function clamp(value: number | null | undefined): number | null {
  if (value === null || value === undefined || Number.isNaN(value)) return null;
  return Math.max(0, Math.min(100, Math.round(value)));
}
