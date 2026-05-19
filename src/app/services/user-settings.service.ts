import { Injectable, signal } from '@angular/core';

export type SubtitleSize = 'small' | 'medium' | 'large';
export type VideoQuality = 'auto' | 'low' | 'medium' | 'high';

export interface UserSettings {
  autoplayNext: boolean;
  autoplayPreviews: boolean;
  subtitleSize: SubtitleSize;
  videoQuality: VideoQuality;
}

const STORAGE_KEY = 'cineverse-settings';

const DEFAULT_SETTINGS: UserSettings = {
  autoplayNext: true,
  autoplayPreviews: true,
  subtitleSize: 'medium',
  videoQuality: 'auto',
};

@Injectable({ providedIn: 'root' })
export class UserSettingsService {
  autoplayNext = signal(true);
  autoplayPreviews = signal(true);
  subtitleSize = signal<SubtitleSize>('medium');
  videoQuality = signal<VideoQuality>('auto');

  constructor() {
    if (typeof window !== 'undefined') {
      this._load();
    }
  }

  // ── Autoplay ──

  setAutoplayNext(v: boolean) {
    this.autoplayNext.set(v);
    this._save();
  }

  setAutoplayPreviews(v: boolean) {
    this.autoplayPreviews.set(v);
    this._save();
  }

  // ── Subtitles ──

  setSubtitleSize(v: SubtitleSize) {
    this.subtitleSize.set(v);
    this._save();
  }

  // ── Video Quality ──

  setVideoQuality(v: VideoQuality) {
    this.videoQuality.set(v);
    this._save();
  }

  // ── Persistence ──

  private _load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw) as Partial<UserSettings>;

      if (typeof data.autoplayNext === 'boolean') this.autoplayNext.set(data.autoplayNext);
      if (typeof data.autoplayPreviews === 'boolean') this.autoplayPreviews.set(data.autoplayPreviews);
      if (['small', 'medium', 'large'].includes(data.subtitleSize ?? '')) this.subtitleSize.set(data.subtitleSize!);
      if (['auto', 'low', 'medium', 'high'].includes(data.videoQuality ?? '')) this.videoQuality.set(data.videoQuality!);
    } catch {
      // corrupted data — use defaults
    }
  }

  private _save() {
    const data: UserSettings = {
      autoplayNext: this.autoplayNext(),
      autoplayPreviews: this.autoplayPreviews(),
      subtitleSize: this.subtitleSize(),
      videoQuality: this.videoQuality(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }
}
