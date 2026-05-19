import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgClass } from '@angular/common';
import { TranslateService, Lang } from '../../services/translate.service';
import { LoginService } from '../../services/login-service';
import { UserSettingsService, SubtitleSize, VideoQuality } from '../../services/user-settings.service';

@Component({
  selector: 'app-settings',
  imports: [RouterLink, NgClass],
  templateUrl: './settings.html',
  styleUrl: './settings.css',
})
export class Settings {
  saved = signal(false);
  deleteModalOpen = signal(false);
  deleteConfirmText = signal('');
  deleting = signal(false);

  constructor(
    public t8: TranslateService,
    public loginService: LoginService,
    public us: UserSettingsService,
  ) {}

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
    setTimeout(() => this.saved.set(false), 2500);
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
