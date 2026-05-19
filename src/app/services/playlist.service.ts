import { Injectable, signal, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

export interface PlaylistItem {
  id: number;
  media_type: 'movie' | 'tv';
  title: string;
  poster_path: string | null;
  vote_average: number;
  release_date?: string;
  first_air_date?: string;
}

const STORAGE_KEY = 'movies-app-playlist';

@Injectable({
  providedIn: 'root',
})
export class PlaylistService {
  items = signal<PlaylistItem[]>([]);
  private platformId = inject(PLATFORM_ID);

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      this.loadFromStorage();
    }
  }

  /** Agregar item a la lista */
  add(item: PlaylistItem) {
    if (this.has(item.id)) return;
    this.items.update((list) => {
      const updated = [item, ...list];
      this.saveToStorage(updated);
      return updated;
    });
  }

  /** Quitar item de la lista */
  remove(id: number) {
    this.items.update((list) => {
      const updated = list.filter((i) => i.id !== id);
      this.saveToStorage(updated);
      return updated;
    });
  }

  /** Alternar (add/remove) */
  toggle(item: PlaylistItem) {
    if (this.has(item.id)) {
      this.remove(item.id);
    } else {
      this.add(item);
    }
  }

  /** Verificar si un item está en la lista */
  has(id: number): boolean {
    return this.items().some((i) => i.id === id);
  }

  private loadFromStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) this.items.set(JSON.parse(raw));
    } catch {
      // ignore
    }
  }

  private saveToStorage(items: PlaylistItem[]) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore
    }
  }
}
