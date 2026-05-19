import { Component, computed } from '@angular/core';
import { LoginService } from '../../services/login-service';
import { TranslateService } from '../../services/translate.service';

@Component({
  selector: 'app-premium-notification',
  imports: [],
  templateUrl: './premium-notification.html',
  styleUrl: './premium-notification.css',
})
export class PremiumNotification {

  benefits = computed(() => [
    { icon: '🎬', label: this.t8.t('premium.benefit1'), desc: this.t8.t('premium.benefit1-desc') },
    { icon: '⚡', label: this.t8.t('premium.benefit2'), desc: this.t8.t('premium.benefit2-desc') },
    { icon: '📺', label: this.t8.t('premium.benefit3'), desc: this.t8.t('premium.benefit3-desc') },
    { icon: '🔊', label: this.t8.t('premium.benefit4'), desc: this.t8.t('premium.benefit4-desc') },
    { icon: '📋', label: this.t8.t('premium.benefit5'), desc: this.t8.t('premium.benefit5-desc') },
    { icon: '📥', label: this.t8.t('premium.benefit6'), desc: this.t8.t('premium.benefit6-desc') },
  ]);

  constructor(
    public loginService: LoginService,
    public t8: TranslateService,
  ) {}

  close() {
    this.loginService.closePremiumNotif();
  }

  activatePremium() {
    this.loginService.togglePremium();
    this.close();
  }
}
