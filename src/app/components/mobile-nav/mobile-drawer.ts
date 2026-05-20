import { Component, inject, OnDestroy, effect, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { LoginService } from '../../services/login-service';
import { TranslateService } from '../../services/translate.service';
import { MobileNavService } from '../../services/mobile-nav.service';

@Component({
  selector: 'app-mobile-drawer',
  imports: [RouterLink, RouterLinkActive],
  template: `
    @if (service.isOpen()) {
      <!-- Backdrop -->
      <div
        data-testid="backdrop"
        class="fixed inset-0 z-[9999] bg-black/80 md:hidden animate-[fadeIn_0.2s_ease-out]"
        (click)="onClose()"
        tabindex="-1"
      ></div>

      <!-- Drawer panel -->
      <nav
        data-testid="drawer"
        class="fixed top-0 left-0 bottom-0 z-[10000] w-72 max-w-[85vw] bg-[#1a1a2e] border-r border-white/10 shadow-[4px_0_40px_rgba(0,0,0,0.6)] md:hidden animate-[slideIn_0.25s_ease-out] flex flex-col"
        role="navigation"
        aria-label="Mobile navigation"
      >
        <!-- Header area with close + branding -->
        <div class="flex items-center justify-between px-4 py-4 border-b border-white/5 shrink-0">
          <span class="text-white font-bold text-sm tracking-wide">CineVerse</span>
          <button
            (click)="onClose()"
            class="w-8 h-8 flex items-center justify-center rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-all duration-200 cursor-pointer"
            type="button"
            aria-label="Close menu"
          >
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
            </svg>
          </button>
        </div>

        <!-- Nav links -->
        <div class="flex flex-col py-2 px-2 gap-0.5 overflow-y-auto grow">
          <a
            data-testid="nav-link"
            class="mobile-nav-link"
            routerLink="/home"
            routerLinkActive="mobile-nav-link-active"
            [routerLinkActiveOptions]="{ exact: true }"
            (click)="onNavigate()"
          >{{ t8.t('nav.home') }}</a>

          <a
            data-testid="nav-link"
            class="mobile-nav-link"
            routerLink="/movies"
            routerLinkActive="mobile-nav-link-active"
            (click)="onNavigate()"
          >{{ t8.t('nav.movies') }}</a>

          <a
            data-testid="nav-link"
            class="mobile-nav-link"
            routerLink="/series"
            routerLinkActive="mobile-nav-link-active"
            (click)="onNavigate()"
          >{{ t8.t('nav.series') }}</a>

          <a
            data-testid="nav-link"
            class="mobile-nav-link"
            routerLink="/anime"
            routerLinkActive="mobile-nav-link-active"
            (click)="onNavigate()"
          >{{ t8.t('nav.anime') }}</a>

          <a
            data-testid="nav-link"
            class="mobile-nav-link"
            routerLink="/cartoons"
            routerLinkActive="mobile-nav-link-active"
            (click)="onNavigate()"
          >{{ t8.t('nav.cartoons') }}</a>

          <a
            data-testid="nav-link"
            class="mobile-nav-link"
            routerLink="/news"
            routerLinkActive="mobile-nav-link-active"
            (click)="onNavigate()"
          >{{ t8.t('nav.news') }}</a>

          <div class="border-t border-white/5 my-2 mx-3"></div>

          @if (loginService.premiumStatus()) {
            <a
              data-testid="nav-link-my-list"
              class="mobile-nav-link"
              routerLink="/my-playlist"
              routerLinkActive="mobile-nav-link-active"
              (click)="onNavigate()"
            >{{ t8.t('nav.my-list') }}</a>
          }
        </div>
      </nav>
    }
  `,
  styles: [`
    .mobile-nav-link {
      display: flex;
      align-items: center;
      padding: 0.65rem 0.85rem;
      font-size: 0.9rem;
      font-weight: 500;
      color: rgba(255, 255, 255, 0.65);
      text-decoration: none;
      border-radius: 0.5rem;
      transition: all 0.2s ease;
    }
    .mobile-nav-link:hover {
      color: white;
      background-color: rgba(255, 255, 255, 0.06);
    }
    .mobile-nav-link-active {
      color: white !important;
      font-weight: 600 !important;
      background-color: rgba(255, 255, 255, 0.05);
    }
    @keyframes slideIn {
      from { transform: translateX(-100%); opacity: 0; }
      to { transform: translateX(0); opacity: 1; }
    }
    @keyframes fadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }
    @media (prefers-reduced-motion: reduce) {
      @keyframes slideIn {
        from { transform: none; opacity: 1; }
        to { transform: none; opacity: 1; }
      }
      @keyframes fadeIn {
        from { opacity: 1; }
        to { opacity: 1; }
      }
      .mobile-nav-link { transition: none; }
    }
  `],
})
export class MobileDrawer implements OnDestroy {
  service = inject(MobileNavService);
  loginService = inject(LoginService);
  t8 = inject(TranslateService);
  private platformId = inject(PLATFORM_ID);

  private escapeHandler = (e: KeyboardEvent) => {
    if (e.key === 'Escape') this.service.close();
  };

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      effect(() => {
        if (this.service.isOpen()) {
          document.addEventListener('keydown', this.escapeHandler);
          document.body.style.overflow = 'hidden';
        } else {
          document.removeEventListener('keydown', this.escapeHandler);
          document.body.style.overflow = '';
        }
      });
    }
  }

  ngOnDestroy(): void {
    if (isPlatformBrowser(this.platformId)) {
      document.removeEventListener('keydown', this.escapeHandler);
      document.body.style.overflow = '';
    }
  }

  onClose() {
    this.service.close();
  }

  onNavigate() {
    this.service.close();
  }
}
