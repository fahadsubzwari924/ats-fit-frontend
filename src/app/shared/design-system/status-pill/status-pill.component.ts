import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { IconComponent } from '../icon/icon.component';
import { MenuComponent, MenuTriggerDirective } from '../menu/menu.component';
import { MenuGroup } from '../menu/menu.model';
import { JOB_STAGES, JobStatus, jobStageInfo, jobStatusInfo } from './job-status.constants';

/**
 * A job's status (design system `StatusPill`, `.tl-status`). With
 * `showStage` the pill names the stage and the detailed status beside it.
 * `interactive` turns it into a menu of every status, grouped by stage.
 */
@Component({
  selector: 'app-status-pill',
  standalone: true,
  imports: [IconComponent, MenuComponent, MenuTriggerDirective, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <ng-template #inner>
      <app-icon [name]="icon()" [size]="size() === 'sm' ? 12 : 14" [strokeWidth]="2" />
      <span>{{ mainLabel() }}</span>
      @if (detail()) {
        <span class="tl-status__detail">· {{ detail() }}</span>
      }
    </ng-template>
    @if (interactive()) {
      <app-menu label="Change status" [items]="menuItems()" [align]="align()" [minWidth]="220" (picked)="statusChange.emit($any($event))">
        <button
          appMenuTrigger
          type="button"
          [class]="classes() + ' tl-status--button'"
          [disabled]="disabled()"
          [attr.aria-label]="'Status: ' + mainLabel() + (detail() ? ', ' + detail() : '') + '. Change status'"
        >
          <ng-container *ngTemplateOutlet="inner" />
          <app-icon name="chevron-down" [size]="12" [strokeWidth]="2" class="tl-status__chev" />
        </button>
      </app-menu>
    } @else {
      <span [class]="classes()"><ng-container *ngTemplateOutlet="inner" /></span>
    }
  `,
})
export class StatusPillComponent {
  readonly status = input.required<JobStatus>();
  readonly showStage = input(false);
  readonly size = input<'sm' | 'md'>('md');
  readonly interactive = input(false);
  readonly disabled = input(false);
  readonly align = input<'start' | 'end'>('start');
  readonly statusChange = output<JobStatus>();

  private readonly info = computed(() => jobStatusInfo(this.status()));
  private readonly stage = computed(() => (this.showStage() ? jobStageInfo(this.info().stage) : null));

  protected readonly icon = computed(() => this.stage()?.icon ?? this.info().icon);
  protected readonly mainLabel = computed(() => this.stage()?.label ?? this.info().label);
  protected readonly detail = computed(() => {
    const stage = this.stage();
    return stage && stage.label !== this.info().label ? this.info().label : '';
  });
  protected readonly classes = computed(
    () => `tl-status tl-status--${this.stage()?.tone ?? this.info().tone} tl-status--${this.size()}`,
  );
  protected readonly menuItems = computed<MenuGroup[]>(() =>
    JOB_STAGES.map((stage) => ({
      kind: 'group',
      label: stage.label,
      items: stage.statuses.map((status) => {
        const info = jobStatusInfo(status);
        return { id: status, label: info.label, icon: info.icon, tone: info.tone, checked: status === this.status() };
      }),
    })),
  );
}
