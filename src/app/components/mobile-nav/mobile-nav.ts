import { Component, inject, effect, OnDestroy } from '@angular/core';
import { RouterLink, RouterLinkActive, Router } from '@angular/router';
import { LoginService } from '../../services/login-service';
import { TranslateService } from '../../services/translate.service';

@Component({
  selector: 'app-mobile-nav',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <!-- Hamburger button — visible on mobile only -->
    <button
      data-testid="hamburger"
      class="md:hidden flex items-center justify-center w-10 h-10 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-all duration-200 cursor-pointer"
      (click)="toggle()"
      type="button"
      aria-label="Menu"
      aria-expanded="false"
    >
      <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"/>
      </svg>
    </button>

    <!-- Drawer overlay — shown when open -->
    @if (isOpen) {
      <div
        data-testid="backdrop"
        class="fixed inset-0 z-[9998] bg-black/80 md:hidden animate-[fadeIn_0.2s_ease-out]"
        (click)="close()"
        tabindex="-1"
      ></div>

      <nav
        data-testid="drawer"
        class="fixed top-0 left-0 bottom-0 z-[9999] w-72 max-w-[85vw] bg-[#1a1a2e] border-r border-white/10 shadow-[4px_0_40px_rgba(0,0,0,0.6)] md:hidden animate-[slideIn_0.25s_ease-out]"
        role="navigation"
        aria-label="Mobile navigation"
      >
        <!-- Header area with close + branding -->
        <div class="flex items-center justify-between px-4 py-4 border-b border-white/5">
          <span class="text-white font-bold text-sm tracking-wide">CineVerse</span>
          <button
            (click)="close()"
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
        <div class="flex flex-col py-2 px-2 gap-0.5">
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
  styles: `
    .mobile-nav-link {
      display: block;
      padding: 0.65rem 1rem;
      font-size: 0.95rem;
      font-weight: 500;
      color: rgba(255, 255, 255, 0.7);
      text-decoration: none;
      border-radius: 0.5rem;
      transition: all 0.2s ease;
    }

    .mobile-nav-link:hover {
      color: white;
      background-color: rgba(255, 255, 255, 0.05);
    }

    .mobile-nav-link-active {
      color: white !important;
      font-weight: 600 !important;
      background-color: rgba(255, 255, 255, 0.04);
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

    .mobile-nav-link:hover {
      color: white;
      background-color: rgba(255, 255, 255, 0.1);
    }

    .mobile-nav-link-active {
      color: #e50914 !important;
      font-weight: 600 !important;
      background-color: rgba(229, 9, 20, 0.12);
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
  `,
})
export class MobileNav implements OnDestroy {
  loginService = inject(LoginService);
  t8 = inject(TranslateService);
  private router = inject(Router);

  isOpen = false;

  private escapeHandler = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      this.isOpen = false;
    }
  };

  constructor() {
    effect(() => {
      if (this.isOpen) {
        document.addEventListener('keydown', this.escapeHandler);
        document.body.style.overflow = 'hidden';
      } else {
        document.removeEventListener('keydown', this.escapeHandler);
        document.body.style.overflow = '';
      }
    });
  }

  ngOnDestroy(): void {
    document.removeEventListener('keydown', this.escapeHandler);
    document.body.style.overflow = '';
  }

  toggle(): void {
    this.isOpen = !this.isOpen;
  }

  close(): void {
    this.isOpen = false;
  }

  onNavigate(): void {
    this.close();
  }
}
