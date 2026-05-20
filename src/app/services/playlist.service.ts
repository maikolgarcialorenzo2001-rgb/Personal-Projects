import { Injectable, signal, PLATFORM_ID, inject, effect } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { LoginService } from './login-service';
import type { Profile } from '../models/user';

export interface PlaylistItem {
  id: number;
  media_type: 'movie' | 'tv';
  title: string;
  poster_path: string | null;
  vote_average: number;
  release_date?: string;
  first_air_date?: string;
}

const STORAGE_PREFIX = 'movies-app-playlist';

@Injectable({
  providedIn: 'root',
})
export class PlaylistService {
  items = signal<PlaylistItem[]>([]);
  private platformId = inject(PLATFORM_ID);
  private login = inject(LoginService);

  /** Current user ID — empty string when logged out */
  private get _userId(): string {
    return this.login.user()?.id ?? '';
  }

  /** Storage key changes per user: movies-app-playlist or movies-app-playlist-{userId} */
  private get _storageKey(): string {
    const uid = this._userId;
    return uid ? `${STORAGE_PREFIX}-${uid}` : STORAGE_PREFIX;
  }

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      // Load initial data for the current user
      this.loadFromStorage();

      // React to user changes — save old, load new
      effect(() => {
        const user = this.login.user();
        this._onUserChange(user);
      });
    }
  }

  /** Tracks the last user ID we loaded data for — allows detecting user switches */
  private _lastUserId = '';

  /** Guard to prevent re-entry while save/load is in progress */
  private _switching = false;

  private _onUserChange(user: Profile | null) {
    if (this._switching) return;
    this._switching = true;
    try {
      const newId = user?.id ?? '';
      if (newId === this._lastUserId) return;
      const prevId = this._lastUserId;
      this._lastUserId = newId;

      // Save current items under the PREVIOUS key before loading the new one
      if (prevId !== '') {
        const prevKey = prevId ? `${STORAGE_PREFIX}-${prevId}` : STORAGE_PREFIX;
        try {
          localStorage.setItem(prevKey, JSON.stringify(this.items()));
        } catch { /* ignore */ }
      }

      // Load from the NEW user's key
      this.loadFromStorage();
    } finally {
      this._switching = false;
    }
  }

  add(item: PlaylistItem) {
    if (this.has(item.id)) return;
    this.items.update((list) => {
      const updated = [item, ...list];
      this.saveToStorage(updated);
      return updated;
    });
  }

  remove(id: number) {
    this.items.update((list) => {
      const updated = list.filter((i) => i.id !== id);
      this.saveToStorage(updated);
      return updated;
    });
  }

  toggle(item: PlaylistItem) {
    if (this.has(item.id)) {
      this.remove(item.id);
    } else {
      this.add(item);
    }
  }

  has(id: number): boolean {
    return this.items().some((i) => i.id === id);
  }

  private loadFromStorage() {
    try {
      const raw = localStorage.getItem(this._storageKey);
      if (raw) {
        this.items.set(JSON.parse(raw));
      } else {
        // No data for this user — start fresh
        this.items.set([]);
      }
    } catch {
      this.items.set([]);
    }
  }

  private saveToStorage(items: PlaylistItem[]) {
    try {
      localStorage.setItem(this._storageKey, JSON.stringify(items));
    } catch {
      // ignore
    }
  }
}
