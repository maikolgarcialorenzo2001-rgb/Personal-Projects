import { Component, signal, DestroyRef, inject } from '@angular/core';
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
  loginService = inject(LoginService);
  t8 = inject(TranslateService);
  private router = inject(Router);

  private destroyRef = inject(DestroyRef);
  errorStatus = signal<string | null>(null);
  isLoading = signal(false);
  showSlowMessage = signal(false);

  loginForm: FormGroup;
  email: FormControl;
  password: FormControl;

  constructor() {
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
    const slowTimer = setTimeout(() => this.showSlowMessage.set(true), 3000);
    this.destroyRef.onDestroy(() => clearTimeout(slowTimer));

    try {
      const { error } = await this.loginService.signIn(this.email.value, this.password.value);

      clearTimeout(slowTimer);
      this.showSlowMessage.set(false);

      if (error) {
        this.errorStatus.set(this.translateLoginError(error));
        this.isLoading.set(false);
      } else {
        this.isLoading.set(false);
        this.router.navigate(['/home']);
      }
    } catch {
      clearTimeout(slowTimer);
      this.showSlowMessage.set(false);
      this.errorStatus.set(this.t8.t('login.connection-error'));
      this.isLoading.set(false);
    }
  }

  /** Traduce errores de Supabase */
  private translateLoginError(error: unknown): string {
    const msg =
      typeof error === 'object' && error !== null && 'message' in error
        ? String((error as { message: unknown }).message).toLowerCase()
        : '';
    if (msg.includes('invalid login credentials')) return this.t8.t('login.invalid-credentials');
    if (msg.includes('email not confirmed')) return this.t8.t('login.email-not-confirmed');
    if (msg.includes('rate limit')) return this.t8.t('login.rate-limit');
    if (msg.includes('network') || msg.includes('fetch'))
      return this.t8.t('login.connection-error');
    return this.t8.t('login.invalid-credentials');
  }
}
