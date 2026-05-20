import { Component, inject } from '@angular/core';
import { MobileNavService } from '../../services/mobile-nav.service';

@Component({
  selector: 'app-mobile-nav',
  template: `
    <button
      data-testid="hamburger"
      class="md:hidden flex items-center justify-center w-10 h-10 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-all duration-200 cursor-pointer"
      (click)="service.toggle()"
      type="button"
      aria-label="Menu"
      [attr.aria-expanded]="service.isOpen()"
    >
      <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"/>
      </svg>
    </button>
  `,
  styles: [`:host { display: contents; }`],
})
export class MobileNav {
  service = inject(MobileNavService);
}
