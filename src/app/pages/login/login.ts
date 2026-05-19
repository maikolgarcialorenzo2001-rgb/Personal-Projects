import { Component, signal } from '@angular/core';
import { RouterLink, Router } from '@angular/router';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NgClass } from '@angular/common';
import { LoginService } from '../../services/login-service';
import { TranslateService } from '../../services/translate.service';

@Component({
  selector: 'app-login',
  imports: [RouterLink, ReactiveFormsModule, NgClass],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  errorStatus = signal<string | null>(null);
  isLoading = signal(false);
  showSlowMessage = signal(false);
  private _slowTimer: ReturnType<typeof setTimeout> | null = null;

  loginForm: FormGroup;
  email: FormControl;
  password: FormControl;

  constructor(
    public loginService: LoginService,
    public t8: TranslateService,
    private router: Router,
  ) {
    this.email = new FormControl('', [Validators.required, Validators.email]);
    this.password = new FormControl('', Validators.required);
    this.loginForm = new FormGroup({
      email: this.email,
      password: this.password,
    });
  }

  async handleLogin() {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.errorStatus.set(null);

    // Si tarda > 3s, mostramos mensaje de aviso
    this._slowTimer = setTimeout(() => this.showSlowMessage.set(true), 3000);

    try {
      const { error } = await this.loginService.signIn(
        this.email.value,
        this.password.value,
      );

      this._clearSlowTimer();

      if (error) {
        this.errorStatus.set(this.translateLoginError(error));
        this.isLoading.set(false);
      } else {
        this.isLoading.set(false);
        this.router.navigate(['/home']);
      }
    } catch (err: any) {
      this._clearSlowTimer();
      this.errorStatus.set(this.t8.t('login.connection-error'));
      this.isLoading.set(false);
    }
  }

  /** Traduce errores de Supabase */
  private translateLoginError(error: any): string {
    const msg = (error?.message ?? '').toLowerCase();
    if (msg.includes('invalid login credentials')) return this.t8.t('login.invalid-credentials');
    if (msg.includes('email not confirmed')) return this.t8.t('login.email-not-confirmed');
    if (msg.includes('rate limit')) return this.t8.t('login.rate-limit');
    if (msg.includes('network') || msg.includes('fetch')) return this.t8.t('login.connection-error');
    return this.t8.t('login.invalid-credentials');
  }

  private _clearSlowTimer() {
    if (this._slowTimer) {
      clearTimeout(this._slowTimer);
      this._slowTimer = null;
    }
    this.showSlowMessage.set(false);
  }
}
