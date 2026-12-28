import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  contentChild,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { IconComponent } from '../icon/icon.component';
import { uniqueId } from '../util/unique-id.util';
import { MenuAction, MenuEntry } from './menu.model';

/** Marks the button that opens an `app-menu`. */
@Directive({ selector: '[appMenuTrigger]', standalone: true })
export class MenuTriggerDirective {
  readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
}

/**
 * Menu button (WAI-ARIA), design system `.tl-jmenu`. Put a button with
 * `appMenuTrigger` inside; pick an item to get its id from `picked`.
 */
@Component({
  selector: 'app-menu',
  standalone: true,
  imports: [IconComponent, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'tl-jmenu',
    '(click)': 'onHostClick($event)',
    '(keydown)': 'onTriggerKey($event)',
    '(document:mousedown)': 'onDocument($event)',
    '(document:touchstart)': 'onDocument($event)',
  },
  template: `
    <ng-content />
    @if (open()) {
      <div
        #list
        role="menu"
        tabindex="-1"
        [id]="id + '-list'"
        [attr.aria-label]="label()"
        [class]="'tl-jmenu__list tl-jmenu__list--' + align() + (placement() === 'top' ? ' tl-jmenu__list--top' : '')"
        [style.min-width.px]="minWidth()"
        (keydown)="onListKey($event)"
      >
        @for (entry of items(); track $index) {
          @switch (entry.kind) {
            @case ('separator') {
              <div role="separator" class="tl-jmenu__sep"></div>
            }
            @case ('group') {
              <div role="group" class="tl-jmenu__group" [attr.aria-labelledby]="id + '-g' + $index">
                <div [id]="id + '-g' + $index" class="tl-jmenu__label" role="presentation">{{ entry.label }}</div>
                @for (item of entry.items; track item.id) {
                  <ng-container *ngTemplateOutlet="row; context: { $implicit: item }" />
                }
              </div>
            }
            @default {
              <ng-container *ngTemplateOutlet="row; context: { $implicit: entry }" />
            }
          }
        }
      </div>
    }
    <ng-template #row let-item>
      <button
        type="button"
        tabindex="-1"
        [attr.role]="item.checked !== undefined ? 'menuitemradio' : 'menuitem'"
        [attr.aria-checked]="item.checked !== undefined ? !!item.checked : null"
        [disabled]="item.disabled"
        class="tl-jmenu__item"
        [class.tl-jmenu__item--danger]="item.danger"
        [class.tl-jmenu__item--checked]="item.checked"
        (click)="pick(item)"
      >
        @if (item.icon) {
          <span class="tl-jmenu__icon" [class]="item.tone ? 'tl-jmenu__icon tl-jtone--' + item.tone : 'tl-jmenu__icon'">
            <app-icon [name]="item.icon" [size]="16" />
          </span>
        }
        <span class="tl-jmenu__text">
          {{ item.label }}
          @if (item.description) {
            <span class="tl-jmenu__desc">{{ item.description }}</span>
          }
        </span>
        @if (item.checked !== undefined) {
          <span class="tl-jmenu__check">
            @if (item.checked) {
              <app-icon name="check" [size]="16" />
            }
          </span>
        }
      </button>
    </ng-template>
  `,
})
export class MenuComponent {
  readonly items = input.required<readonly MenuEntry[]>();
  readonly label = input.required<string>();
  readonly align = input<'start' | 'end'>('start');
  readonly placement = input<'bottom' | 'top'>('bottom');
  readonly minWidth = input<number | null>(null);
  readonly picked = output<string>();

  protected readonly id = uniqueId('tl-jmenu');
  protected readonly open = signal(false);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly trigger = contentChild.required(MenuTriggerDirective);
  private readonly list = viewChild<ElementRef<HTMLElement>>('list');
  private focusLast = false;

  constructor() {
    effect(() => {
      const button = this.trigger().element.nativeElement;
      button.setAttribute('aria-haspopup', 'menu');
      button.setAttribute('aria-expanded', String(this.open()));
      if (this.open()) button.setAttribute('aria-controls', `${this.id}-list`);
      else button.removeAttribute('aria-controls');
    });
    effect(() => {
      const list = this.list()?.nativeElement;
      if (!list) return;
      const items = this.itemElements();
      const checked = list.querySelector<HTMLElement>('[aria-checked="true"]:not([disabled])');
      const target = this.focusLast ? items[items.length - 1] : (checked ?? items[0]);
      setTimeout(() => target?.focus());
    });
  }

  close(returnFocus = false): void {
    this.open.set(false);
    if (returnFocus) this.trigger().element.nativeElement.focus();
  }

  protected onHostClick(event: MouseEvent): void {
    if (this.trigger().element.nativeElement.contains(event.target as Node)) {
      this.focusLast = false;
      this.open.update((open) => !open);
    }
  }

  protected onTriggerKey(event: KeyboardEvent): void {
    if (!this.trigger().element.nativeElement.contains(event.target as Node)) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      this.focusLast = event.key === 'ArrowUp';
      this.open.set(true);
    }
  }

  protected onDocument(event: Event): void {
    if (this.open() && !this.host.nativeElement.contains(event.target as Node)) this.close();
  }

  protected onListKey(event: KeyboardEvent): void {
    const items = this.itemElements();
    const index = items.indexOf(document.activeElement as HTMLElement);
    const focus = (i: number) => items[(i + items.length) % items.length]?.focus();
    switch (event.key) {
      case 'ArrowDown':
        focus(index + 1);
        break;
      case 'ArrowUp':
        focus(index - 1);
        break;
      case 'Home':
        focus(0);
        break;
      case 'End':
        focus(items.length - 1);
        break;
      case 'Escape':
        event.stopPropagation();
        this.close(true);
        break;
      case 'Tab':
        this.close();
        return;
      default:
        return;
    }
    event.preventDefault();
  }

  protected pick(item: MenuAction): void {
    this.close(true);
    this.picked.emit(item.id);
  }

  private itemElements(): HTMLElement[] {
    const list = this.list()?.nativeElement;
    return list ? Array.from(list.querySelectorAll<HTMLElement>('[role^="menuitem"]:not([disabled])')) : [];
  }
}
