import { Component, HostListener, ElementRef, signal } from '@angular/core';
import { LoginService } from '../../services/login-service';
import { TranslateService } from '../../services/translate.service';

@Component({
  selector: 'app-search-menu',
  imports: [],
  templateUrl: './search-menu.html',
  styleUrl: './search-menu.css',
})
export class SearchMenu {
  menuOpen = signal(false);

  constructor(
    private el: ElementRef,
    public loginService: LoginService,
    public t8: TranslateService,
  ) {}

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

  @HostListener('document:click', ['$event'])
  onClickOutside(event: Event) {
    if (this.menuOpen() && !this.el.nativeElement.contains(event.target)) {
      this.closeMenu();
    }
  }
}
