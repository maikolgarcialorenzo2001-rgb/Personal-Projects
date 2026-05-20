import { Component, OnInit, signal, DestroyRef, inject, OnDestroy } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TermsService } from '../../services/terms-service';
import { CommonModule, NgClass } from '@angular/common';
import { FormService } from '../../services/form-service';
import { LoginService } from '../../services/login-service';
import { TranslateService } from '../../services/translate.service';

@Component({
  selector: 'app-create-account',
  imports: [ReactiveFormsModule, RouterLink, NgClass, CommonModule],
  templateUrl: './create-account.html',
  styleUrl: './create-account.css',
})
export class CreateAccount implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  termsService = inject(TermsService);
  formValues = inject(FormService);
  loginService = inject(LoginService);
  t8 = inject(TranslateService);
  private router = inject(Router);

  private destroyRef = inject(DestroyRef);
  newUserForm: FormGroup;
  name: FormControl;
  lastName: FormControl;
  email: FormControl;
  password: FormControl;
  confirmPassword: FormControl;
  terms: FormControl;

  termParam = 'terms';
  samePassw = signal<boolean>(true);
  successMessage = signal<string | null>(null);
  creationError = signal<string | null>(null);
  isLoading = signal(false);
  showSlowMessage = signal(false);

  constructor() {
    this.name = new FormControl('', [Validators.required, Validators.minLength(2)]);
    this.lastName = new FormControl('', [Validators.required, Validators.minLength(2)]);
    this.email = new FormControl('', [Validators.required, Validators.email]);
    this.password = new FormControl('', [Validators.required, Validators.minLength(8)]);
    this.confirmPassword = new FormControl('', Validators.required);
    this.terms = new FormControl('', Validators.required);

    this.newUserForm = new FormGroup({
      name: this.name,
      lastName: this.lastName,
      email: this.email,
      password: this.password,
      confirmPassword: this.confirmPassword,
      terms: this.terms,
    });
  }

  ngOnInit(): void {
    this.termParam = this.route.snapshot.paramMap.get('terms')!;
    if (this.termsService.hasReadTerms()) {
      this.newUserForm.get('terms')?.setValue(true);
    }
    const saved = this.formValues.getFormData<Record<string, unknown>>();
    if (saved) {
      this.newUserForm.patchValue(saved);
    }
  }

  ngOnDestroy() {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { terms, ...rest } = this.newUserForm.value;
    this.formValues.setFormData<Partial<Record<string, unknown>>>(rest);
  }

  async handleForm() {
    const pass = this.newUserForm.get('password')?.value;
    const confirm = this.newUserForm.get('confirmPassword')?.value;

    if (this.newUserForm.valid && this.termsService.hasReadTerms()) {
      if (pass === confirm) {
        this.samePassw.set(true);
        this.creationError.set(null);

        this.isLoading.set(true);
        const slowTimer = setTimeout(() => this.showSlowMessage.set(true), 3000);
        this.destroyRef.onDestroy(() => clearTimeout(slowTimer));

        try {
          const { authResponse } = await this.loginService.signUp(
            this.email.value,
            this.password.value,
            this.name.value,
            this.lastName.value,
          );

          clearTimeout(slowTimer);
          this.showSlowMessage.set(false);
          this.isLoading.set(false);

          if (authResponse.error) {
            this.creationError.set(authResponse.error.message);
            return;
          }

          this.newUserForm.reset();
          this.formValues.clearFormData();
          this.successMessage.set('Account created successfully!');
          this.loginService.logedStatus.set(true);

          // Mostramos la notificación 1.5s y redirigimos
          const redirectTimer = setTimeout(() => {
            this.successMessage.set(null);
            this.router.navigate(['/home'], { replaceUrl: true });
          }, 1500);
          this.destroyRef.onDestroy(() => clearTimeout(redirectTimer));
        } catch (err: unknown) {
          clearTimeout(slowTimer);
          this.showSlowMessage.set(false);
          this.isLoading.set(false);
          const message =
            err instanceof Error ? err.message : 'Connection error. Please try again.';
          this.creationError.set(message);
        }
      } else {
        this.samePassw.set(false);
        this.newUserForm.markAllAsTouched();
      }
    } else {
      this.newUserForm.markAllAsTouched();
    }
  }
}
