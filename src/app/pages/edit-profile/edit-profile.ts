import { Component, signal, DestroyRef, inject, afterNextRender } from '@angular/core';
import { RouterLink, Router } from '@angular/router';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NgClass } from '@angular/common';
import { LoginService } from '../../services/login-service';
import { TranslateService } from '../../services/translate.service';

@Component({
  selector: 'app-edit-profile',
  imports: [RouterLink, ReactiveFormsModule, NgClass],
  templateUrl: './edit-profile.html',
  styleUrl: './edit-profile.css',
})
export class EditProfile {
  loginService = inject(LoginService);
  t8 = inject(TranslateService);
  private router = inject(Router);

  private destroyRef = inject(DestroyRef);
  isSaving = signal(false);
  saved = signal(false);
  errorStatus = signal<string | null>(null);

  profileForm: FormGroup;
  name: FormControl;
  lastName: FormControl;

  constructor() {
    this.name = new FormControl('', Validators.required);
    this.lastName = new FormControl('', Validators.required);
    this.profileForm = new FormGroup({
      name: this.name,
      lastName: this.lastName,
    });

    afterNextRender(() => {
      // Precargar datos del perfil
      const user = this.loginService.user();
      if (user) {
        this.name.setValue(user.name);
        this.lastName.setValue(user.lastName);
      } else {
        // Si el perfil no se cargó aún, refrescamos
        this.loginService.refreshProfile().then(() => {
          const u = this.loginService.user();
          if (u) {
            this.name.setValue(u.name);
            this.lastName.setValue(u.lastName);
          }
        });
      }
    });
  }

  async handleSave() {
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }

    this.isSaving.set(true);
    this.saved.set(false);
    this.errorStatus.set(null);

    try {
      await this.loginService.updateProfile(this.name.value, this.lastName.value);
      this.isSaving.set(false);
      this.saved.set(true);

      // Ocultar el mensaje de éxito después de 3s
      const timer = setTimeout(() => this.saved.set(false), 3000);
      this.destroyRef.onDestroy(() => clearTimeout(timer));
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : this.t8.t('edit-profile.error');
      this.errorStatus.set(message);
      this.isSaving.set(false);
    }
  }
}
