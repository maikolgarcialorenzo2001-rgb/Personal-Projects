import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ContentPageService, PanelState } from './content-page.service';
import { of, throwError } from 'rxjs';
import type { TmdbPaginatedResponse, TmdbMovieResult } from '../models/tmdb';

describe('ContentPageService', () => {
  let service: ContentPageService;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let mockTmdb: any;

  const mockResponse: TmdbPaginatedResponse<TmdbMovieResult> = {
    page: 1,
    total_pages: 5,
    total_results: 50,
    results: [
      {
        id: 1,
        title: 'Test Movie',
        overview: 'Overview',
        poster_path: '/path.jpg',
        backdrop_path: null,
        vote_average: 7.5,
        release_date: '2024-01-01',
        genre_ids: [1],
        original_language: 'en',
        popularity: 100,
      },
    ],
  };

  beforeEach(() => {
    mockTmdb = {
      getPopularMovies: vi.fn(() => of(mockResponse)),
      discoverMovies: vi.fn(() => of(mockResponse)),
      searchMovies: vi.fn(() => of(mockResponse)),
    };
    service = new ContentPageService();
  });

  describe('loadPanel', () => {
    it('should populate panel state with results on first page', () => {
      const panel: PanelState<TmdbMovieResult> = {
        results: [],
        page: 1,
        totalPages: 1,
        loadingMore: false,
      };

      service.loadPanel(panel, mockTmdb.getPopularMovies(), true);

      expect(panel.results).toHaveLength(1);
      expect(panel.results[0].title).toBe('Test Movie');
      expect(panel.page).toBe(1);
      expect(panel.totalPages).toBe(5);
      expect(panel.loadingMore).toBe(false);
    });

    it('should append results when loading page > 1', () => {
      const panel: PanelState<TmdbMovieResult> = {
        results: [{ id: 0, title: 'Existing' } as TmdbMovieResult],
        page: 1,
        totalPages: 5,
        loadingMore: false,
      };

      service.loadPanel(panel, mockTmdb.getPopularMovies(), false);

      expect(panel.results).toHaveLength(2);
      expect(panel.results[0].title).toBe('Existing');
      expect(panel.results[1].title).toBe('Test Movie');
    });

    it('should set loadingMore=false on error', () => {
      const panel: PanelState<TmdbMovieResult> = {
        results: [],
        page: 1,
        totalPages: 1,
        loadingMore: false,
      };
      mockTmdb.getPopularMovies = vi.fn(() => throwError(() => new Error('API error')));

      const errors: string[] = [];
      service.loadPanel(panel, mockTmdb.getPopularMovies(), true, (err) => errors.push(err));

      expect(panel.loadingMore).toBe(false);
      expect(errors).toHaveLength(1);
    });

    it('should call onDone callback when complete', () => {
      const panel: PanelState<TmdbMovieResult> = {
        results: [],
        page: 1,
        totalPages: 1,
        loadingMore: false,
      };
      let doneCalled = false;

      service.loadPanel(panel, mockTmdb.getPopularMovies(), true, undefined, () => {
        doneCalled = true;
      });

      expect(doneCalled).toBe(true);
    });
  });

  describe('loadMorePanel', () => {
    it('should not load if already loadingMore', () => {
      const panel: PanelState<TmdbMovieResult> = {
        results: [],
        page: 1,
        totalPages: 5,
        loadingMore: true,
      };
      const loadFn = vi.fn();

      service.loadMorePanel(panel, loadFn);

      expect(loadFn).not.toHaveBeenCalled();
    });

    it('should not load if page >= totalPages', () => {
      const panel: PanelState<TmdbMovieResult> = {
        results: [],
        page: 5,
        totalPages: 5,
        loadingMore: false,
      };
      const loadFn = vi.fn();

      service.loadMorePanel(panel, loadFn);

      expect(loadFn).not.toHaveBeenCalled();
    });

    it('should call loadFn with next page', () => {
      const panel: PanelState<TmdbMovieResult> = {
        results: [],
        page: 2,
        totalPages: 5,
        loadingMore: false,
      };
      const loadFn = vi.fn();

      service.loadMorePanel(panel, loadFn);

      expect(loadFn).toHaveBeenCalledWith(3);
      expect(panel.loadingMore).toBe(true);
    });
  });

  describe('resetAllPanels', () => {
    it('should reset all panels to initial state', () => {
      const panels: PanelState<TmdbMovieResult>[] = [
        { results: [{ id: 1 } as TmdbMovieResult], page: 3, totalPages: 10, loadingMore: true },
        { results: [{ id: 2 } as TmdbMovieResult], page: 5, totalPages: 10, loadingMore: false },
      ];

      service.resetAllPanels(panels);

      for (const p of panels) {
        expect(p.results).toEqual([]);
        expect(p.page).toBe(1);
        expect(p.totalPages).toBe(1);
        expect(p.loadingMore).toBe(false);
      }
    });
  });
});
