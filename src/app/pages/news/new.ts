import { Component, signal, OnDestroy, afterNextRender, inject } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { Header } from '../../components/header/header';
import { MoviesPanel } from '../../components/movies-panel/movies-panel';
import { FilterBar } from '../../components/filter-bar/filter-bar';
import { FilterEngine } from '../../services/filter-engine.service';
import { TmdbService } from '../../services/tmdb-service';
import { TranslateService } from '../../services/translate.service';
import { ContentPageService, PanelState } from '../../services/content-page.service';
import type { TmdbTvResult, TmdbPaginatedResponse } from '../../models/tmdb';

/** TMDB TV genre ID for News */
const NEWS_GENRE_ID = 10763;

@Component({
  selector: 'app-news',
  imports: [Header, MoviesPanel, FilterBar],
  templateUrl: './new.html',
  styleUrl: './new.css',
})
export class News implements OnDestroy {
  private tmdb = inject(TmdbService);
  engine = inject(FilterEngine);
  t8 = inject(TranslateService);
  private cps = inject(ContentPageService);

  popular: PanelState<TmdbTvResult> = { results: [], page: 1, totalPages: 1, loadingMore: false };
  topRated: PanelState<TmdbTvResult> = { results: [], page: 1, totalPages: 1, loadingMore: false };
  trending: PanelState<TmdbTvResult> = { results: [], page: 1, totalPages: 1, loadingMore: false };

  isLoading = signal(true);
  isRefreshing = signal(false);
  error = signal<string | null>(null);

  private cancel$ = new Subject<void>();
  private destroy$ = new Subject<void>();

  constructor() {
    this.engine.reset();
    this.engine.genreId.set(NEWS_GENRE_ID);
    afterNextRender(() => this.loadAllPanels());

    this.t8.langChange$.pipe(takeUntil(this.destroy$)).subscribe(() => {
      this.cancel$.next();
      this.resetAllPanels();
      this.loadAllPanels();
    });
  }

  ngOnDestroy() {
    this.cancel$.complete();
    this.destroy$.next();
    this.destroy$.complete();
  }

  onFilterChange() {
    this.isRefreshing.set(true);
    this.resetAllPanels();
    this.loadAllPanels();
  }

  private resetAllPanels() {
    this.cps.resetAllPanels([this.popular, this.topRated, this.trending]);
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

  private loadPopularPage(page: number, onDone?: () => void) {
    const obs = this.engine.discover('tv', undefined, page);
    this.loadPanel(this.popular, obs, page === 1, onDone);
  }

  private loadTopRatedPage(page: number, onDone?: () => void) {
    const sort = this.engine.sortBy() === 'popularity.desc' ? 'sort_by=vote_average.desc' : '';
    const obs = this.engine.discover('tv', sort, page);
    this.loadPanel(this.topRated, obs, page === 1, onDone);
  }

  private loadTrendingPage(page: number, onDone?: () => void) {
    const sort =
      this.engine.sortBy() === 'popularity.desc' ? 'sort_by=primary_release_date.desc' : '';
    const obs = this.engine.discover('tv', sort, page);
    this.loadPanel(this.trending, obs, page === 1, onDone);
  }

  loadMorePopular() {
    this.loadMorePanel(this.popular, (p) => this.loadPopularPage(p));
  }
  loadMoreTopRated() {
    this.loadMorePanel(this.topRated, (p) => this.loadTopRatedPage(p));
  }
  loadMoreTrending() {
    this.loadMorePanel(this.trending, (p) => this.loadTrendingPage(p));
  }

  private loadMorePanel(state: PanelState<TmdbTvResult>, loadFn: (page: number) => void) {
    if (state.loadingMore || state.page >= state.totalPages) return;
    state.loadingMore = true;
    loadFn(state.page + 1);
  }

  private loadPanel(
    state: PanelState<TmdbTvResult>,
    obs: Observable<TmdbPaginatedResponse<TmdbTvResult>>,
    isFirstPage: boolean,
    onDone?: () => void,
  ) {
    this.cps.loadPanel(
      state,
      obs.pipe(takeUntil(this.cancel$)),
      isFirstPage,
      () => {
        this.error.set(this.t8.t('news.error-load'));
      },
      onDone,
    );
  }
}
