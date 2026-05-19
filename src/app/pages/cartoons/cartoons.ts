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
const CARTOONS_GENRE_ID = 16;
/** Solo animación en inglés (occidental) — excluye anime japonés */
const CARTOONS_EXTRA_PARAMS = 'with_original_language=en';

interface PanelState {
  results: any[];
  page: number;
  totalPages: number;
  loadingMore: boolean;
}

@Component({
  selector: 'app-cartoons',
  imports: [Header, MoviesPanel, FilterBar],
  templateUrl: './cartoons.html',
  styleUrl: './cartoons.css',
})
export class Cartoons implements OnDestroy {
  popular: PanelState = { results: [], page: 1, totalPages: 1, loadingMore: false };
  action: PanelState = { results: [], page: 1, totalPages: 1, loadingMore: false };
  comedy: PanelState = { results: [], page: 1, totalPages: 1, loadingMore: false };
  topRated: PanelState = { results: [], page: 1, totalPages: 1, loadingMore: false };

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
    this.engine.genreId.set(CARTOONS_GENRE_ID);

    this.route.queryParams.pipe(takeUntil(this.destroy$)).subscribe((params) => {
      const q = params['q'] || null;
      if (q !== null) {
        this.engine.query.set(q);
        this.engine.genreId.set(null);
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
      window.history.replaceState({}, '', '/cartoons');
    }
  }

  private resetAllPanels() {
    for (const p of [this.popular, this.action, this.comedy, this.topRated, this.searchPanel]) {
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
      { state: this.action, load: this.loadActionPage.bind(this) },
      { state: this.comedy, load: this.loadComedyPage.bind(this) },
      { state: this.topRated, load: this.loadTopRatedPage.bind(this) },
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
    const q = this.engine.query();
    const obs = q ? this.engine.searchMovies(page) : this.engine.discover('movie', CARTOONS_EXTRA_PARAMS, page);
    this.loadPanel(this.popular, obs, page === 1, onDone);
  }

  private loadActionPage(page: number, onDone?: () => void) {
    const sort = this.engine.sortBy() === 'popularity.desc' ? 'sort_by=vote_count.desc' : '';
    const extra = [CARTOONS_EXTRA_PARAMS, sort].filter(Boolean).join('&');
    const obs = this.engine.discover('movie', extra, page);
    this.loadPanel(this.action, obs, page === 1, onDone);
  }

  private loadComedyPage(page: number, onDone?: () => void) {
    const sort = this.engine.sortBy() === 'popularity.desc' ? 'sort_by=primary_release_date.desc' : '';
    const extra = [CARTOONS_EXTRA_PARAMS, sort].filter(Boolean).join('&');
    const obs = this.engine.discover('movie', extra, page);
    this.loadPanel(this.comedy, obs, page === 1, onDone);
  }

  private loadTopRatedPage(page: number, onDone?: () => void) {
    const sort = this.engine.sortBy() === 'popularity.desc' ? 'sort_by=vote_average.desc' : '';
    const extra = [CARTOONS_EXTRA_PARAMS, sort].filter(Boolean).join('&');
    const obs = this.engine.discover('movie', extra, page);
    this.loadPanel(this.topRated, obs, page === 1, onDone);
  }

  // ── Search ──

  private loadSearchPage(page: number) {
    if (page === 1) this.isLoading.set(true);
    this.error.set(null);
    this.searchPanel.loadingMore = page > 1;
    this.engine.searchMovies(page).pipe(takeUntil(this.cancel$)).subscribe({
      next: (data) => {
        this.searchPanel.results = page === 1
          ? (data.results ?? [])
          : [...this.searchPanel.results, ...(data.results ?? [])];
        this.searchPanel.page = data.page ?? 1;
        this.searchPanel.totalPages = data.total_pages ?? 1;
        this.searchPanel.loadingMore = false;
        this.isLoading.set(false);
      },
      error: () => {
        this.error.set(this.t8.t('cartoons.error-load'));
        this.searchPanel.loadingMore = false;
        this.isLoading.set(false);
      },
    });
  }

  // ── Load more ──

  loadMorePopular() { this.loadMorePanel(this.popular, (p) => this.loadPopularPage(p)); }
  loadMoreAction() { this.loadMorePanel(this.action, (p) => this.loadActionPage(p)); }
  loadMoreComedy() { this.loadMorePanel(this.comedy, (p) => this.loadComedyPage(p)); }
  loadMoreTopRated() { this.loadMorePanel(this.topRated, (p) => this.loadTopRatedPage(p)); }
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
        this.error.set(this.t8.t('cartoons.error-load'));
        state.loadingMore = false;
        onDone?.();
      },
    });
  }
}
