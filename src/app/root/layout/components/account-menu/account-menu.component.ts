import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  HostListener,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AppRoutes } from '@core/constants/app-routes.contant';
import { ResumeState } from '@core/states/resume.state';
import { UserState } from '@core/states/user.state';
import { StorageService } from '@shared/services/storage.service';
import { IconComponent } from '@shared/design-system';
import { initialsFrom } from './initials.util';

/** Avatar button in the top bar: who is signed in, billing and sign out. */
@Component({
  selector: 'app-account-menu',
  standalone: true,
  imports: [RouterLink, IconComponent],
  templateUrl: './account-menu.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
})
export class AccountMenuComponent {
  private readonly router = inject(Router);
  private readonly userState = inject(UserState);
  private readonly resumeState = inject(ResumeState);
  private readonly storageService = inject(StorageService);
  private readonly root = viewChild.required<ElementRef<HTMLElement>>('root');
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');

  protected readonly settingsRoute = AppRoutes.SETTINGS;
  protected readonly user = this.userState.currentUser;
  protected readonly initials = computed(() => initialsFrom(this.user()?.fullName));
  protected readonly open = signal(false);

  protected toggle(): void {
    this.open.update((value) => !value);
  }

  protected close(returnFocus = false): void {
    this.open.set(false);
    if (returnFocus) this.trigger().nativeElement.focus();
  }

  protected signOut(): void {
    this.close();
    this.userState.resetState();
    this.resumeState.resetState();
    this.storageService.clear();
    void this.router.navigateByUrl(AppRoutes.SIGNIN);
  }

  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: MouseEvent): void {
    if (this.open() && !this.root().nativeElement.contains(event.target as Node)) this.close();
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.open()) this.close(true);
  }
}
