import { Component, signal, inject } from '@angular/core';
import { RouterLink, Router } from '@angular/router';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
  AbstractControl,
  ValidationErrors,
} from '@angular/forms';
import { NgClass } from '@angular/common';
import { LoginService } from '../../services/login-service';
import { TranslateService } from '../../services/translate.service';

@Component({
  selector: 'app-forgot-password',
  imports: [RouterLink, ReactiveFormsModule, NgClass],
  templateUrl: './forgot-password.html',
  styleUrl: './forgot-password.css',
})
export class ForgotPassword {
  loginService = inject(LoginService);
  t8 = inject(TranslateService);
  private router = inject(Router);

  submitted = signal(false);
  resetDone = signal(false);
  isLoading = signal(false);
  errorStatus = signal<string | null>(null);

  forgotForm: FormGroup;
  email: FormControl;

  newPassword: FormControl;
  confirmPassword: FormControl;
  resetForm: FormGroup;

  constructor() {
    this.email = new FormControl('', [Validators.required, Validators.email]);
    this.forgotForm = new FormGroup({ email: this.email });

    this.newPassword = new FormControl('', [Validators.required, Validators.minLength(6)]);
    this.confirmPassword = new FormControl('', Validators.required);
    this.resetForm = new FormGroup(
      {
        newPassword: this.newPassword,
        confirmPassword: this.confirmPassword,
      },
      { validators: this._passwordsMatch },
    );
  }

  private _passwordsMatch(control: AbstractControl): ValidationErrors | null {
    const pwd = control.get('newPassword')?.value;
    const confirm = control.get('confirmPassword')?.value;
    return pwd === confirm ? null : { mismatch: true };
  }

  async handleSubmit() {
    if (this.forgotForm.invalid) {
      this.forgotForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.errorStatus.set(null);

    try {
      await this.loginService.resetPasswordForEmail(this.email.value);
      this.isLoading.set(false);
      this.submitted.set(true);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Error sending reset link.';
      this.errorStatus.set(message);
      this.isLoading.set(false);
    }
  }

  async handleResetPassword() {
    if (this.resetForm.invalid) {
      this.resetForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.errorStatus.set(null);

    try {
      await this.loginService.updatePassword(this.newPassword.value);
      this.isLoading.set(false);
      this.resetDone.set(true);
      this.loginService.clearRecovery();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Error updating password.';
      this.errorStatus.set(message);
      this.isLoading.set(false);
    }
  }
}
