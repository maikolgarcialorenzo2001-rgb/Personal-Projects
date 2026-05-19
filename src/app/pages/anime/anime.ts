import { Component, signal, OnDestroy } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Observable, Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { Header } from '../../components/header/header';
import { MoviesPanel } from '../../components/movies-panel/movies-panel';
import { FilterBar } from '../../components/filter-bar/filter-bar';
import { FilterEngine } from '../../services/filter-engine.service';
import { TmdbService } from '../../services/tmdb-service';
import { TranslateService } from '../../services/translate.service';

/** TMDB genre ID for Animation */
const ANIME_GENRE_ID = 16;
/** Always filter by Japanese-language originals for anime */
const ANIME_EXTRA_PARAMS = 'with_original_language=ja';

interface PanelState {
  results: any[];
  page: number;
  totalPages: number;
  loadingMore: boolean;
}

@Component({
  selector: 'app-anime',
  imports: [Header, MoviesPanel, FilterBar],
  templateUrl: './anime.html',
  styleUrl: './anime.css',
})
export class Anime implements OnDestroy {
  popular: PanelState = { results: [], page: 1, totalPages: 1, loadingMore: false };
  topRated: PanelState = { results: [], page: 1, totalPages: 1, loadingMore: false };
  trending: PanelState = { results: [], page: 1, totalPages: 1, loadingMore: false };

  // ── Search mode ──
  isSearching = signal(false);
  searchPanel: PanelState = { results: [], page: 1, totalPages: 1, loadingMore: false };

  isLoading = signal(true);
  isRefreshing = signal(false);
  error = signal<string | null>(null);

  private cancel$ = new Subject<void>();
  private destroy$ = new Subject<void>();

  constructor(
    private route: ActivatedRoute,
    private tmdb: TmdbService,
    public engine: FilterEngine,
    public t8: TranslateService,
  ) {
    this.engine.reset();
    this.engine.genreId.set(ANIME_GENRE_ID);

    this.route.queryParams.pipe(takeUntil(this.destroy$)).subscribe((params) => {
      const q = params['q'] || null;
      if (q !== null) {
        this.engine.query.set(q);
        this.engine.year.set(null);
        this.isSearching.set(true);
        this.loadSearchPage(1);
      } else {
        this.isSearching.set(false);
        this.loadAllPanels();
      }
    });

    this.t8.langChange$.pipe(takeUntil(this.destroy$)).subscribe(() => {
      this.cancel$.next();
      if (this.isSearching()) {
        this.loadSearchPage(1);
      } else {
        this.resetAllPanels();
        this.loadAllPanels();
      }
    });
  }

  ngOnDestroy() {
    this.cancel$.complete();
    this.destroy$.next();
    this.destroy$.complete();
  }

  onFilterChange() {
    this.isSearching.set(false);
    this.isRefreshing.set(true);
    this.resetAllPanels();
    this.loadAllPanels();
    if (!this.engine.query() && typeof window !== 'undefined') {
      window.history.replaceState({}, '', '/anime');
    }
  }

  private resetAllPanels() {
    for (const p of [this.popular, this.topRated, this.trending, this.searchPanel]) {
      p.results = [];
      p.page = 1;
      p.totalPages = 1;
      p.loadingMore = false;
    }
  }

  private loadAllPanels() {
    this.error.set(null);
    this.isLoading.set(true);

    const panels = [
      { state: this.popular, load: this.loadPopularPage.bind(this) },
      { state: this.topRated, load: this.loadTopRatedPage.bind(this) },
      { state: this.trending, load: this.loadTrendingPage.bind(this) },
    ];

    let completed = 0;
    for (const panel of panels) {
      panel.load(1, () => {
        completed++;
        if (completed === panels.length) {
          this.isLoading.set(false);
          this.isRefreshing.set(false);
        }
      });
    }
  }

  // ── Queries individuales ──

  private loadPopularPage(page: number, onDone?: () => void) {
    const obs = this.engine.discover('movie', ANIME_EXTRA_PARAMS, page);
    this.loadPanel(this.popular, obs, page === 1, onDone);
  }

  private loadTopRatedPage(page: number, onDone?: () => void) {
    const sort = this.engine.sortBy() === 'popularity.desc' ? 'sort_by=vote_average.desc' : '';
    const extra = [ANIME_EXTRA_PARAMS, sort].filter(Boolean).join('&');
    const obs = this.engine.discover('movie', extra, page);
    this.loadPanel(this.topRated, obs, page === 1, onDone);
  }

  private loadTrendingPage(page: number, onDone?: () => void) {
    const sort = this.engine.sortBy() === 'popularity.desc' ? 'sort_by=primary_release_date.desc' : '';
    const extra = [ANIME_EXTRA_PARAMS, sort].filter(Boolean).join('&');
    const obs = this.engine.discover('movie', extra, page);
    this.loadPanel(this.trending, obs, page === 1, onDone);
  }

  // ── Search ──

  private loadSearchPage(page: number) {
    if (page === 1) this.isLoading.set(true);
    this.error.set(null);
    this.searchPanel.loadingMore = page > 1;
    this.engine.searchMovies(page).pipe(takeUntil(this.cancel$)).subscribe({
      next: (data) => {
        let newItems = (data.results ?? []).filter(
          (m: any) => m.original_language === 'ja' && m.genre_ids?.includes(ANIME_GENRE_ID),
        );
        this.searchPanel.results = page === 1 ? newItems : [...this.searchPanel.results, ...newItems];
        this.searchPanel.page = data.page ?? 1;
        this.searchPanel.totalPages = data.total_pages ?? 1;
        this.searchPanel.loadingMore = false;
        this.isLoading.set(false);
      },
      error: () => {
        this.error.set(this.t8.t('anime.error-load'));
        this.searchPanel.loadingMore = false;
        this.isLoading.set(false);
      },
    });
  }

  // ── Load more ──

  loadMorePopular() { this.loadMorePanel(this.popular, (p) => this.loadPopularPage(p)); }
  loadMoreTopRated() { this.loadMorePanel(this.topRated, (p) => this.loadTopRatedPage(p)); }
  loadMoreTrending() { this.loadMorePanel(this.trending, (p) => this.loadTrendingPage(p)); }
  loadMoreSearch() { this.loadMorePanel(this.searchPanel, (p) => this.loadSearchPage(p)); }

  private loadMorePanel(state: PanelState, loadFn: (page: number) => void) {
    if (state.loadingMore || state.page >= state.totalPages) return;
    state.loadingMore = true;
    loadFn(state.page + 1);
  }

  // ── Helper ──

  private loadPanel(state: PanelState, obs: Observable<any>, isFirstPage: boolean, onDone?: () => void) {
    state.loadingMore = !isFirstPage;
    obs.pipe(takeUntil(this.cancel$)).subscribe({
      next: (data) => {
        state.page = data.page ?? 1;
        state.totalPages = data.total_pages ?? 1;
        state.results = isFirstPage ? (data.results ?? []) : [...state.results, ...(data.results ?? [])];
        state.loadingMore = false;
        onDone?.();
      },
      error: () => {
        this.error.set(this.t8.t('anime.error-load'));
        state.loadingMore = false;
        onDone?.();
      },
    });
  }
}
