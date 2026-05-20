import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import type { TmdbPaginatedResponse } from '../models/tmdb';

/** Generic panel state for paginated content lists */
export interface PanelState<T> {
  results: T[];
  page: number;
  totalPages: number;
  loadingMore: boolean;
}

/**
 * Reusable service for loading paginated content panels.
 * Uses composition over inheritance — pages pass their PanelState<T> objects
 * as params instead of extending a base class.
 */
@Injectable({ providedIn: 'root' })
export class ContentPageService {
  constructor() {}

  /**
   * Load a single page into a panel state.
   * @param state The panel state to populate
   * @param obs Observable that emits the paginated response
   * @param isFirstPage Whether this is the initial page (replaces results) or a subsequent page (appends)
   * @param onError Optional error handler callback
   * @param onDone Optional completion callback
   */
  loadPanel<T>(
    state: PanelState<T>,
    obs: Observable<TmdbPaginatedResponse<T>>,
    isFirstPage: boolean,
    onError?: (error: string) => void,
    onDone?: () => void,
  ): void {
    state.loadingMore = !isFirstPage;
    obs.subscribe({
      next: (data) => {
        state.page = data.page ?? 1;
        state.totalPages = data.total_pages ?? 1;
        state.results = isFirstPage
          ? (data.results ?? [])
          : [...state.results, ...(data.results ?? [])];
        state.loadingMore = false;
        onDone?.();
      },
      error: () => {
        state.loadingMore = false;
        onError?.('error-load');
        onDone?.();
      },
    });
  }

  /**
   * Attempt to load the next page of a panel.
   * Guards against duplicate loads and end-of-list.
   * @param state The panel state to advance
   * @param loadFn Function that loads a specific page number
   */
  loadMorePanel<T>(state: PanelState<T>, loadFn: (page: number) => void): void {
    if (state.loadingMore || state.page >= state.totalPages) return;
    state.loadingMore = true;
    loadFn(state.page + 1);
  }

  /**
   * Reset multiple panels to their initial empty state.
   * @param panels Array of panel states to reset
   */
  resetAllPanels<T>(panels: PanelState<T>[]): void {
    for (const p of panels) {
      p.results = [];
      p.page = 1;
      p.totalPages = 1;
      p.loadingMore = false;
    }
  }
}
