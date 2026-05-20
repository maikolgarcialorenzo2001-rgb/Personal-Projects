import { Component, signal, DestroyRef, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgClass } from '@angular/common';
import { TranslateService, Lang } from '../../services/translate.service';
import { LoginService } from '../../services/login-service';
import {
  UserSettingsService,
  SubtitleSize,
  VideoQuality,
} from '../../services/user-settings.service';

@Component({
  selector: 'app-settings',
  imports: [RouterLink, NgClass],
  templateUrl: './settings.html',
  styleUrl: './settings.css',
})
export class Settings {
  t8 = inject(TranslateService);
  loginService = inject(LoginService);
  us = inject(UserSettingsService);

  private destroyRef = inject(DestroyRef);
  saved = signal(false);
  deleteModalOpen = signal(false);
  deleteConfirmText = signal('');
  deleting = signal(false);

  setLang(l: Lang) {
    this.t8.setLang(l);
    this._showSaved();
  }

  setAutoplayNext(v: boolean) {
    this.us.setAutoplayNext(v);
    this._showSaved();
  }

  setAutoplayPreviews(v: boolean) {
    this.us.setAutoplayPreviews(v);
    this._showSaved();
  }

  setSubtitleSize(v: SubtitleSize) {
    this.us.setSubtitleSize(v);
    this._showSaved();
  }

  setVideoQuality(v: VideoQuality) {
    this.us.setVideoQuality(v);
    this._showSaved();
  }

  private _showSaved() {
    this.saved.set(true);
    const timer = setTimeout(() => this.saved.set(false), 2500);
    this.destroyRef.onDestroy(() => clearTimeout(timer));
  }

  /** Typed event handler for delete confirm input — eliminates $any cast in template */
  onDeleteConfirmInput(event: Event) {
    this.deleteConfirmText.set((event.target as HTMLInputElement).value);
  }

  openDeleteModal() {
    this.deleteModalOpen.set(true);
    this.deleteConfirmText.set('');
  }

  closeDeleteModal() {
    this.deleteModalOpen.set(false);
    this.deleteConfirmText.set('');
  }

  async confirmDelete() {
    if (this.deleteConfirmText() !== 'DELETE') return;

    this.deleting.set(true);
    try {
      await this.loginService.deleteAccount();
    } catch {
      this.deleting.set(false);
      this.closeDeleteModal();
    }
  }
}
