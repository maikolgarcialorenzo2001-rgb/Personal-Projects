import { Injectable, inject } from '@angular/core';
import { SupabaseService } from './supabase.service';
import type { PlaylistItem } from './playlist.service';

export interface SyncPlaylistItem extends PlaylistItem {
  added_at?: string;
}

const OFFLINE_QUEUE_KEY = 'movies-app-sync-queue';

interface QueuedAction {
  type: 'add' | 'remove';
  item: SyncPlaylistItem;
  timestamp: number;
}

@Injectable({
  providedIn: 'root',
})
export class PlaylistSyncService {
  private supabase = inject(SupabaseService);

  /** Whether we're currently syncing with Supabase */
  private _syncing = false;

  /** Whether the last sync failed due to network issues */
  private _offline = false;

  /**
   * Sync: on login, fetch from Supabase and merge with localStorage.
   * Last-write-wins by added_at timestamp.
   */
  async syncOnLogin(localItems: PlaylistItem[]): Promise<PlaylistItem[]> {
    if (!this.supabase.isReady) return localItems;

    try {
      const remoteItems = await this.supabase.getUserPlaylist();

      // Build a map of remote items keyed by movie_id
      const remoteMap = new Map<number, SyncPlaylistItem>();
      for (const r of remoteItems) {
        remoteMap.set(r.movie_id, {
          id: r.movie_id,
          media_type: r.media_type,
          title: r.title,
          poster_path: r.poster_path,
          vote_average: r.vote_average,
          release_date: r.release_date,
          first_air_date: r.first_air_date,
          added_at: r.added_at,
        });
      }

      // Merge: for each local item, keep the one with the latest added_at
      const merged = new Map<number, SyncPlaylistItem>();

      // First add all local items
      for (const item of localItems) {
        merged.set(item.id, { ...item, added_at: new Date().toISOString() });
      }

      // Then overlay remote items — last-write-wins
      for (const [id, remote] of remoteMap) {
        const local = merged.get(id);
        if (!local) {
          // Remote-only item — add it
          merged.set(id, remote);
        } else {
          // Both exist — last-write-wins by added_at
          const localTime = local.added_at ? new Date(local.added_at).getTime() : 0;
          const remoteTime = remote.added_at ? new Date(remote.added_at).getTime() : 0;
          if (remoteTime > localTime) {
            merged.set(id, remote);
          }
        }
      }

      return Array.from(merged.values()).map(({ added_at, ...item }) => item);
    } catch (err) {
      console.warn('[PlaylistSync] Login sync failed, keeping local data:', err);
      return localItems;
    }
  }

  /**
   * Sync: after adding an item, upsert to Supabase.
   * If offline, queue the action for later.
   */
  async syncAdd(item: PlaylistItem, userId: string): Promise<void> {
    if (!this.supabase.isReady || !userId) return;

    const action: QueuedAction = { type: 'add', item, timestamp: Date.now() };

    if (this._offline) {
      this._queueAction(action);
      return;
    }

    try {
      await this.supabase.upsertPlaylistItem({
        user_id: userId,
        movie_id: item.id,
        media_type: item.media_type,
        title: item.title,
        poster_path: item.poster_path,
        vote_average: item.vote_average,
        release_date: item.release_date,
        first_air_date: item.first_air_date,
      });
    } catch (err) {
      console.warn('[PlaylistSync] Add sync failed, queuing:', err);
      this._offline = true;
      this._queueAction(action);
    }
  }

  /**
   * Sync: after removing an item, delete from Supabase.
   * If offline, queue the action for later.
   */
  async syncRemove(item: PlaylistItem): Promise<void> {
    if (!this.supabase.isReady) return;

    const action: QueuedAction = { type: 'remove', item, timestamp: Date.now() };

    if (this._offline) {
      this._queueAction(action);
      return;
    }

    try {
      await this.supabase.deletePlaylistItem(item.id, item.media_type);
    } catch (err) {
      console.warn('[PlaylistSync] Remove sync failed, queuing:', err);
      this._offline = true;
      this._queueAction(action);
    }
  }

  /**
   * Attempt to flush any queued offline actions.
   * Called when connectivity is restored or on next login.
   */
  async flushQueue(userId: string): Promise<void> {
    if (!this.supabase.isReady || !userId) return;

    const queue = this._getQueue();
    if (queue.length === 0) return;

    this._syncing = true;
    const failed: QueuedAction[] = [];

    for (const action of queue) {
      try {
        if (action.type === 'add') {
          await this.supabase.upsertPlaylistItem({
            user_id: userId,
            movie_id: action.item.id,
            media_type: action.item.media_type,
            title: action.item.title,
            poster_path: action.item.poster_path,
            vote_average: action.item.vote_average,
            release_date: action.item.release_date,
            first_air_date: action.item.first_air_date,
          });
        } else {
          await this.supabase.deletePlaylistItem(action.item.id, action.item.media_type);
        }
      } catch (err) {
        console.warn('[PlaylistSync] Queue flush failed for action:', action, err);
        failed.push(action);
      }
    }

    // Keep only failed actions in the queue
    this._setQueue(failed);
    this._offline = failed.length > 0;
    this._syncing = false;
  }

  /** Clear the sync queue (e.g., on logout) */
  clearQueue(): void {
    this._setQueue([]);
    this._offline = false;
  }

  private _queueAction(action: QueuedAction): void {
    const queue = this._getQueue();
    queue.push(action);
    this._setQueue(queue);
  }

  private _getQueue(): QueuedAction[] {
    try {
      const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  private _setQueue(queue: QueuedAction[]): void {
    try {
      localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
    } catch {
      // ignore
    }
  }
}
