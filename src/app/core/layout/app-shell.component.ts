import { CommonModule } from '@angular/common';
import {
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  OnInit,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ScToastContainerComponent } from '../../shared/ui';
import { AuthStore } from '../auth/auth.store';
import { APP_STRINGS } from '../l10n/app-strings';
import { NotificationsStore } from '../notifications/notifications.store';
import { NotificationsPanelComponent } from './notifications-panel.component';
import { SessionWarningModalComponent } from './session-warning-modal.component';

interface NavLinkItem {
  label: string;
  route: string;
  icon: string;
}

@Component({
  selector: 'app-shell',
  imports: [
    CommonModule,
    FormsModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    NotificationsPanelComponent,
    SessionWarningModalComponent,
    ScToastContainerComponent,
  ],
  template: `
    <div class="flex min-h-screen flex-col bg-background">
      <a
        href="#main-content"
        class="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Saltar al contenido principal
      </a>
      <header class="sticky top-0 z-30 border-b border-border bg-surface">
        <div class="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div class="flex items-center gap-3">
            <a
              [routerLink]="homeRoute"
              class="flex items-center gap-2 text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
            >
              <span class="material-symbols-rounded text-[26px]" aria-hidden="true"
                >local_hospital</span
              >
              <span class="text-lg font-bold tracking-tight text-ink">
                {{ strings.appName }}
              </span>
              <span class="hidden rounded bg-primary-light px-2 py-0.5 text-xs font-semibold text-primary sm:inline-block">
                {{ strings.portalSubtitle }}
              </span>
            </a>
          </div>

          @if (authStore.isProfessional()) {
            <form
              (ngSubmit)="submitQuickSearch()"
              class="hidden max-w-sm flex-1 sm:flex"
              role="search"
            >
              <label for="topbar-patient-search" class="sr-only">
                Buscar paciente por documento
              </label>
              <div class="relative w-full">
                <span
                  class="material-symbols-rounded pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-text-muted"
                  aria-hidden="true"
                  >search</span
                >
                <input
                  #quickSearchInput
                  id="topbar-patient-search"
                  type="text"
                  name="quickDocument"
                  [(ngModel)]="quickSearchQuery"
                  placeholder="Buscar paciente por DNI (atajo /)"
                  class="h-10 w-full rounded-control border border-border bg-background pl-9 pr-3 text-sm text-ink placeholder:text-text-muted focus:border-primary focus:bg-surface focus:outline-none"
                />
              </div>
            </form>
          }

          <div class="flex items-center gap-2">
            <button
              type="button"
              (click)="notificationsOpen.set(true)"
              aria-label="Abrir notificaciones"
              class="relative inline-flex h-11 min-w-[44px] items-center justify-center rounded-control border border-border bg-surface px-2.5 text-ink hover:bg-background"
            >
              <span class="material-symbols-rounded text-[21px]" aria-hidden="true"
                >notifications</span
              >
              @if (notificationsStore.unreadCount() > 0) {
                <span
                  class="sc-tabular ml-1.5 rounded-full bg-critical px-1.5 py-0.5 text-[11px] font-bold text-white"
                >
                  {{ notificationsStore.unreadCount() }}
                </span>
              }
            </button>

            <div class="relative">
              <button
                type="button"
                (click)="userMenuOpen.set(!userMenuOpen())"
                [attr.aria-expanded]="userMenuOpen()"
                class="flex min-h-[44px] items-center gap-2 rounded-control border border-border bg-surface px-3 py-1.5 text-left hover:bg-background"
              >
                <div class="hidden text-right sm:block">
                  <p class="text-xs font-semibold text-ink">{{ fullName }}</p>
                  <p class="text-[11px] text-text-muted">
                    {{ roleLabel }}
                    @if (authStore.profile()?.establishment?.name) {
                      · {{ authStore.profile()?.establishment?.name }}
                    }
                  </p>
                </div>
                <span class="material-symbols-rounded text-[20px] text-primary" aria-hidden="true"
                  >account_circle</span
                >
              </button>

              @if (userMenuOpen()) {
                <div
                  class="absolute right-0 mt-2 w-60 rounded-card border border-border bg-surface p-2 shadow-lg"
                >
                  <div class="border-b border-border/60 px-3 py-2 sm:hidden">
                    <p class="text-sm font-semibold text-ink">{{ fullName }}</p>
                    <p class="text-xs text-text-muted">{{ roleLabel }}</p>
                  </div>
                  <a
                    routerLink="/profile"
                    (click)="userMenuOpen.set(false)"
                    class="flex min-h-[40px] items-center gap-2 rounded-control px-3 py-2 text-sm text-ink hover:bg-background"
                  >
                    <span class="material-symbols-rounded text-[18px]" aria-hidden="true"
                      >person</span
                    >
                    <span>Mi perfil</span>
                  </a>
                  <button
                    type="button"
                    (click)="signOut()"
                    class="flex min-h-[40px] w-full items-center gap-2 rounded-control px-3 py-2 text-left text-sm font-medium text-critical hover:bg-critical-bg"
                  >
                    <span class="material-symbols-rounded text-[18px]" aria-hidden="true"
                      >logout</span
                    >
                    <span>{{ strings.auth.signOutButton }}</span>
                  </button>
                </div>
              }
            </div>
          </div>
        </div>
      </header>

      <div class="mx-auto flex w-full max-w-7xl flex-1 flex-col md:flex-row">
        <aside class="w-full shrink-0 border-b border-border bg-surface md:w-60 md:border-b-0 md:border-r">
          <nav class="flex flex-row gap-1 overflow-x-auto p-3 md:flex-col" aria-label="Menú principal">
            @for (item of navItems; track item.route) {
              <a
                [routerLink]="item.route"
                routerLinkActive="bg-primary-light text-primary font-semibold"
                class="flex min-h-[44px] shrink-0 items-center gap-2.5 rounded-control px-3 py-2 text-sm text-ink transition-colors hover:bg-background"
              >
                <span class="material-symbols-rounded text-[19px]" aria-hidden="true">{{
                  item.icon
                }}</span>
                <span>{{ item.label }}</span>
              </a>
            }
          </nav>
        </aside>

        <main id="main-content" tabindex="-1" class="min-w-0 flex-1 p-4 sm:p-6 focus:outline-none">
          <router-outlet></router-outlet>
        </main>
      </div>
    </div>

    <sc-notifications-panel
      [open]="notificationsOpen()"
      (closed)="notificationsOpen.set(false)"
    ></sc-notifications-panel>
    <sc-session-warning-modal></sc-session-warning-modal>
    <sc-toast-container></sc-toast-container>
  `,
})
export class AppShellComponent implements OnInit, OnDestroy {
  readonly authStore = inject(AuthStore);
  readonly notificationsStore = inject(NotificationsStore);
  private readonly router = inject(Router);
  readonly strings = APP_STRINGS;

  @ViewChild('quickSearchInput')
  quickSearchInput?: ElementRef<HTMLInputElement>;

  quickSearchQuery = '';
  readonly notificationsOpen = signal(false);
  readonly userMenuOpen = signal(false);

  ngOnInit(): void {
    this.notificationsStore.startPolling(30000);
  }

  ngOnDestroy(): void {
    this.notificationsStore.stopPolling();
  }

  @HostListener('document:keydown', ['$event'])
  onDocumentKeydown(event: KeyboardEvent): void {
    if (event.key === '/' && this.authStore.isProfessional()) {
      const tag = (event.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag !== 'input' && tag !== 'textarea' && tag !== 'select') {
        event.preventDefault();
        this.quickSearchInput?.nativeElement.focus();
      }
    }
  }

  get homeRoute(): string {
    return this.authStore.isAdmin()
      ? '/admin/professionals'
      : '/professional/home';
  }

  get fullName(): string {
    const p = this.authStore.profile();
    return p ? `${p.firstNames} ${p.lastNames}` : 'Usuario';
  }

  get roleLabel(): string {
    return this.authStore.isAdmin() ? 'Administrador' : 'Profesional';
  }

  get navItems(): NavLinkItem[] {
    if (this.authStore.isAdmin()) {
      return [
        {
          label: 'Personal de salud',
          route: '/admin/professionals',
          icon: 'badge',
        },
        {
          label: 'Accesos de emergencia',
          route: '/admin/emergency-reviews',
          icon: 'emergency',
        },
        { label: 'Mi perfil', route: '/profile', icon: 'person' },
      ];
    }
    return [
      { label: 'Inicio', route: '/professional/home', icon: 'home' },
      {
        label: 'Solicitudes enviadas',
        route: '/professional/requests',
        icon: 'assignment',
      },
      { label: 'Mi perfil', route: '/profile', icon: 'person' },
    ];
  }

  async submitQuickSearch(): Promise<void> {
    const doc = this.quickSearchQuery.trim();
    if (!doc) {
      await this.router.navigate(['/professional/home']);
      return;
    }
    await this.router.navigate(['/professional/home'], {
      queryParams: { doc },
    });
  }

  async signOut(): Promise<void> {
    this.userMenuOpen.set(false);
    this.notificationsStore.clear();
    await this.authStore.signOut(true);
  }
}
