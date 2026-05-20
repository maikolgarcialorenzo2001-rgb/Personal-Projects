import { NgClass } from '@angular/common';
import { Component, ElementRef, HostListener, signal, inject } from '@angular/core';
import { RouterLink, Router } from '@angular/router';
import { LoginService } from '../../services/login-service';
import { TranslateService } from '../../services/translate.service';
import { FilterEngine } from '../../services/filter-engine.service';

@Component({
  selector: 'app-desktop-user-menu',
  imports: [NgClass, RouterLink],
  templateUrl: './desktop-user-menu.html',
  styleUrl: './desktop-user-menu.css',
})
export class DesktopUserMenu {
  private el = inject(ElementRef);
  private router = inject(Router);
  loginService = inject(LoginService);
  t8 = inject(TranslateService);
  engine = inject(FilterEngine);

  menuOpen = signal<boolean>(false);

  toggleMenu() {
    this.menuOpen.update((v) => !v);
  }

  closeMenu() {
    this.menuOpen.set(false);
  }

  async handleLogout() {
    this.menuOpen.set(false);
    await this.loginService.signOut();
  }

  openPremium() {
    this.menuOpen.set(false);
    this.loginService.openPremiumNotif();
  }

  @HostListener('document:click', ['$event'])
  onClickOutside(event: Event) {
    const clickedInside = this.el.nativeElement.contains(event.target);
    if (this.menuOpen() && !clickedInside) {
      this.closeMenu();
    }
  }
}
