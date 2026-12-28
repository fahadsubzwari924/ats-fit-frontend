import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ButtonDirective } from '../button/button.directive';
import { IconButtonDirective } from '../button/icon-button.directive';
import { IconComponent } from '../icon/icon.component';
import { TairlyIconName } from '../icon/tairly-icons.constants';
import { Toast, ToastService, ToastTone } from './toast.service';

const TONE_ICON: Record<ToastTone, TairlyIconName> = {
  neutral: 'info',
  success: 'check-circle',
  error: 'alert-circle',
};

/** Where toasts appear (design system `.tl-toaster`). Mount once in the app shell. */
@Component({
  selector: 'app-toaster',
  standalone: true,
  imports: [ButtonDirective, IconButtonDirective, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'tl-toaster' },
  template: `
    <ol class="tl-toaster__list" aria-live="polite">
      @for (toast of toastService.toasts(); track toast.id) {
        <li class="tl-toaster__item">
          <div [class]="'tl-toast tl-toast--' + toast.tone" [attr.role]="toast.tone === 'error' ? 'alert' : 'status'">
            <span class="tl-toast__icon"><app-icon [name]="icon(toast.tone)" [size]="18" /></span>
            <div class="tl-toast__content">
              <p class="tl-toast__title">{{ toast.title }}</p>
              @if (toast.description) {
                <p class="tl-toast__desc">{{ toast.description }}</p>
              }
            </div>
            @if (toast.action) {
              <button appButton variant="ghost" size="sm" type="button" class="tl-toast__action" (click)="act(toast)">
                {{ toast.action.label }}
              </button>
            }
            <button appIconButton size="sm" type="button" class="tl-toast__close" aria-label="Dismiss notification" (click)="toastService.dismiss(toast.id)">
              <app-icon name="x" [size]="16" />
            </button>
          </div>
        </li>
      }
    </ol>
  `,
})
export class ToasterComponent {
  protected readonly toastService = inject(ToastService);

  protected icon(tone: ToastTone): TairlyIconName {
    return TONE_ICON[tone];
  }

  protected act(toast: Toast): void {
    this.toastService.dismiss(toast.id);
    toast.action?.run();
  }
}
