import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { ToasterComponent } from '@shared/design-system';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRouteSnapshot, NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { BetaBannerComponent } from '@root/beta-banner/beta-banner.component';
import { SidebarComponent } from './components/sidebar/sidebar.component';
import { TopBarComponent } from './components/top-bar/top-bar.component';
import { BottomNavComponent } from './components/bottom-nav/bottom-nav.component';
import { ROUTE_TITLE_KEY } from './constants/app-nav.constants';

const MAIN_ID = 'main-content';

/**
 * Frame for every signed-in page: sidebar, top bar and a main area that
 * scrolls on its own. Phones get the bottom nav instead of the sidebar.
 */
@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [RouterOutlet, BetaBannerComponent, SidebarComponent, TopBarComponent, BottomNavComponent, ToasterComponent],
  templateUrl: './layout.component.html',
  styleUrl: './layout.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LayoutComponent {
  private readonly router = inject(Router);
  private readonly main = viewChild.required<ElementRef<HTMLElement>>('main');

  protected readonly mainId = MAIN_ID;
  protected readonly pageTitle = signal(this.titleFrom(this.router.routerState.snapshot.root));

  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe(() => {
        const root = this.router.routerState.snapshot.root;
        this.pageTitle.set(this.titleFrom(root));
        // Only <main> scrolls, so the router's window scroll reset does not reach it.
        if (!this.deepest(root).fragment) this.main().nativeElement.scrollTo({ top: 0 });
      });
  }

  protected skipToContent(event: Event): void {
    event.preventDefault();
    this.main().nativeElement.focus();
  }

  private titleFrom(root: ActivatedRouteSnapshot): string {
    let title = '';
    for (let route: ActivatedRouteSnapshot | null = root; route; route = route.firstChild) {
      const value = route.data[ROUTE_TITLE_KEY];
      if (typeof value === 'string') title = value;
    }
    return title;
  }

  private deepest(root: ActivatedRouteSnapshot): ActivatedRouteSnapshot {
    let route = root;
    while (route.firstChild) route = route.firstChild;
    return route;
  }
}
