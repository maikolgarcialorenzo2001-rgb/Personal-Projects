import { Component, OnInit, signal, afterNextRender } from '@angular/core';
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
export class CreateAccount implements OnInit {
  newUserForm: FormGroup;
  name: FormControl;
  lastName: FormControl;
  email: FormControl;
  password: FormControl;
  confirmPassword: FormControl;
  terms: FormControl;

  termParam: string = 'terms';
  samePassw = signal<boolean>(true);
  successMessage = signal<string | null>(null);
  creationError = signal<string | null>(null);
  isLoading = signal(false);
  showSlowMessage = signal(false);
  private _slowTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private route: ActivatedRoute,
    public termsService: TermsService,
    public formValues: FormService,
    public loginService: LoginService,
    public t8: TranslateService,
    private router: Router,
  ) {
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
    const saved = this.formValues.getFormData();
    if (saved) {
      this.newUserForm.patchValue(saved);
    }
  }

  ngOnDestroy() {
    const { terms, ...rest } = this.newUserForm.value;
    this.formValues.setFormData(rest);
  }

  async handleForm() {
    const pass = this.newUserForm.get('password')?.value;
    const confirm = this.newUserForm.get('confirmPassword')?.value;

    if (this.newUserForm.valid && this.termsService.hasReadTerms()) {
      if (pass === confirm) {
        this.samePassw.set(true);
        this.creationError.set(null);

        this.isLoading.set(true);
        this._slowTimer = setTimeout(() => this.showSlowMessage.set(true), 3000);

        try {
          const { authResponse } = await this.loginService.signUp(
            this.email.value,
            this.password.value,
            this.name.value,
            this.lastName.value,
          );

          this._clearSlowTimer();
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
          setTimeout(() => {
            this.successMessage.set(null);
            this.router.navigate(['/home'], { replaceUrl: true });
          }, 1500);
        } catch (err: any) {
          this._clearSlowTimer();
          this.isLoading.set(false);
          this.creationError.set(err?.message || 'Connection error. Please try again.');
        }
        } else {
        this.samePassw.set(false);
        this.newUserForm.markAllAsTouched();
      }
    } else {
      this.newUserForm.markAllAsTouched();
    }
  }

  private _clearSlowTimer() {
    if (this._slowTimer) {
      clearTimeout(this._slowTimer);
      this._slowTimer = null;
    }
    this.showSlowMessage.set(false);
  }
}
