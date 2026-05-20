import { Component, inject } from '@angular/core';
import { Logo } from '../logo/logo';
import { SearchMenu } from '../search-menu/search-menu';
import { DesktopNav } from '../desktop-nav/desktop-nav';
import { MobileNav } from '../mobile-nav/mobile-nav';
import { DesktopUserMenu } from '../desktop-user-menu/desktop-user-menu';
import { PremiumNotification } from '../premium-notification/premium-notification';
import { TranslateService } from '../../services/translate.service';

@Component({
  selector: 'app-header',
  imports: [Logo, SearchMenu, DesktopNav, MobileNav, DesktopUserMenu, PremiumNotification],
  templateUrl: './header.html',
  styleUrl: './header.css',
})
export class Header {
  t8 = inject(TranslateService);
}
