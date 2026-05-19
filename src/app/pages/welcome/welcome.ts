import { Component, afterNextRender } from '@angular/core';
import { Logo } from '../../components/logo/logo';
import { LoginService } from '../../services/login-service';
import { Router, RouterLink } from '@angular/router';
import { TranslateService } from '../../services/translate.service';

@Component({
  selector: 'app-welcome',
  imports: [Logo, RouterLink],
  templateUrl: './welcome.html',
  styleUrl: './welcome.css',
})
export class Welcome {
  constructor(
    private loginService: LoginService,
    private router: Router,
    public t8: TranslateService,
  ) {
    afterNextRender(async () => {
      // Esperamos a que se verifique la sesión (INITIAL_SESSION de Supabase)
      if (this.loginService.isLoading()) {
        await this.loginService.checkSession();
      }

      // Si ya hay sesión activa, redirect directo a home
      if (this.loginService.logedStatus()) {
        this.router.navigate(['/home'], { replaceUrl: true });
      }
    });
  }
}
