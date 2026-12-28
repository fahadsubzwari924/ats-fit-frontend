import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  AlertComponent,
  ButtonDirective,
  ContextHelpComponent,
  DialogComponent,
  IconComponent,
  ToastService,
} from '@shared/design-system';
import { ApiErrorService } from '@shared/services/api-error.service';
import { StorageService } from '@shared/services/storage.service';
import { UserState } from '@core/states/user.state';
import { ResumeState } from '@core/states/resume.state';
import { AppRoutes } from '@core/constants/app-routes.contant';
import { Appearance, AppearanceService } from '@core/services/appearance.service';
import { SettingsService } from '../services/settings.service';
import { SettingsStore } from '../settings.store';
import { CONTACT_URL, DELETE_CONFIRM_WORD } from '../constants/settings.constants';

const NAME_MIN = 2;
const NAME_MAX = 100;

/** Account: name, email, password, appearance, help and deleting the account. */
@Component({
  selector: 'app-account-tab',
  standalone: true,
  imports: [AlertComponent, ButtonDirective, ContextHelpComponent, DialogComponent, IconComponent, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './account-tab.component.html',
  styleUrl: './settings-tabs.scss',
})
export class AccountTabComponent {
  protected readonly store = inject(SettingsStore);
  private readonly service = inject(SettingsService);
  private readonly userState = inject(UserState);
  private readonly resumeState = inject(ResumeState);
  private readonly storage = inject(StorageService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly apiError = inject(ApiErrorService);
  protected readonly appearanceService = inject(AppearanceService);

  protected readonly contactUrl = CONTACT_URL;
  protected readonly confirmWord = DELETE_CONFIRM_WORD;
  protected readonly looks: { value: Appearance; label: string }[] = [
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' },
    { value: 'system', label: 'Same as device' },
  ];

  protected readonly name = signal('');
  protected readonly savingName = signal(false);
  protected readonly nameSaved = signal(false);
  protected readonly nameError = signal<string | null>(null);

  protected readonly sendingLink = signal(false);
  protected readonly linkSent = signal(false);

  protected readonly deleteOpen = signal(false);
  protected readonly typed = signal('');
  protected readonly deleting = signal(false);
  protected readonly deleteError = signal<string | null>(null);

  protected readonly account = this.store.account;
  protected readonly isGoogle = computed(() => this.account()?.signInMethod === 'google');
  protected readonly nameValid = computed(() => {
    const value = this.name().trim();
    return value.length >= NAME_MIN && value.length <= NAME_MAX;
  });
  protected readonly nameChanged = computed(() => this.name().trim() !== (this.account()?.full_name ?? '').trim());
  /** Pro that still renews has to be cancelled first, so nobody is charged after deleting. */
  protected readonly mustCancelFirst = computed(() => {
    const status = this.store.overview()?.status;
    return status === 'active' || status === 'past_due';
  });

  constructor() {
    effect(() => {
      const fullName = this.account()?.full_name ?? '';
      this.name.set(fullName);
    });
  }

  protected onName(value: string): void {
    this.name.set(value);
    this.nameSaved.set(false);
    this.nameError.set(null);
  }

  protected saveName(): void {
    if (!this.nameValid() || !this.nameChanged() || this.savingName()) return;
    this.savingName.set(true);
    this.service.updateName(this.name().trim()).subscribe({
      next: (account) => {
        this.savingName.set(false);
        this.nameSaved.set(true);
        this.store.account.set({ ...this.account()!, ...account });
        this.userState.refreshCurrentUser().subscribe({ error: () => undefined });
      },
      error: (error) => {
        this.savingName.set(false);
        this.nameError.set(this.apiError.parse(error).message);
      },
    });
  }

  protected sendLink(): void {
    const email = this.account()?.email;
    if (!email || this.sendingLink()) return;
    this.sendingLink.set(true);
    this.service.sendPasswordReset(email).subscribe({
      next: () => {
        this.sendingLink.set(false);
        this.linkSent.set(true);
      },
      error: (error) => {
        this.sendingLink.set(false);
        this.toast.error('We couldn’t send the link', this.apiError.parse(error).message);
      },
    });
  }

  protected openDelete(): void {
    this.typed.set('');
    this.deleteError.set(null);
    this.deleteOpen.set(true);
  }

  protected confirmDelete(): void {
    if (this.typed().trim() !== this.confirmWord || this.deleting()) return;
    this.deleting.set(true);
    this.deleteError.set(null);
    this.service.deleteAccount(this.confirmWord).subscribe({
      next: () => {
        this.deleting.set(false);
        this.deleteOpen.set(false);
        this.userState.resetState();
        this.resumeState.resetState();
        this.storage.clear();
        this.toast.success('Your account is deleted', 'We sent a confirmation to your email.');
        void this.router.navigateByUrl(AppRoutes.SIGNIN);
      },
      error: (error) => {
        this.deleting.set(false);
        this.deleteError.set(
          this.apiError.parse(error, {
            codeMap: { ERR_CANCEL_PRO_FIRST: 'Cancel Pro first, so you aren’t charged again. Then delete your account.' },
          }).message,
        );
      },
    });
  }
}
