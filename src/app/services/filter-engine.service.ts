import { Injectable, signal, inject } from '@angular/core';
import { TmdbService } from './tmdb-service';
import { TranslateService } from './translate.service';
import type { Observable } from 'rxjs';
import type {
  TmdbPaginatedResponse,
  TmdbMovieResult,
  TmdbTvResult,
  TmdbContent,
} from '../models/tmdb';

export type SortBy = 'popularity.desc' | 'vote_average.desc' | 'primary_release_date.desc';
export type ContentType = 'movie' | 'tv';

export interface Genre {
  id: number;
  name: string;
}

@Injectable({ providedIn: 'root' })
export class FilterEngine {
  private tmdb = inject(TmdbService);
  private translate = inject(TranslateService);

  genreId = signal<number | null>(null);
  sortBy = signal<SortBy>('popularity.desc');
  year = signal<number | null>(null);
  query = signal<string | null>(null);

  movieGenres = signal<Genre[]>([]);
  tvGenres = signal<Genre[]>([]);
  years = signal<number[]>([]);

  constructor() {
    if (typeof window !== 'undefined') {
      this._init();
      // Recargar géneros cuando cambia el idioma
      this.translate.langChange$.subscribe(() => this._init());
    }
  }

  private _init() {
    this.tmdb.getMovieGenres().subscribe({
      next: (data) => this.movieGenres.set(data.genres ?? []),
    });
    this.tmdb.getTvGenres().subscribe({
      next: (data) => this.tvGenres.set(data.genres ?? []),
    });

    const currentYear = new Date().getFullYear();
    const yrs: number[] = [];
    for (let y = currentYear; y >= 1950; y--) yrs.push(y);
    this.years.set(yrs);
  }

  reset() {
    this.genreId.set(null);
    this.sortBy.set('popularity.desc');
    this.year.set(null);
    this.query.set(null);
  }

  /** Build TMDB discover query string from current filter state */
  buildParams(type: ContentType, includeSort = true, extraParams?: string): string {
    const p: string[] = [];
    const g = this.genreId();
    if (g !== null) p.push(`with_genres=${g}`);
    if (includeSort) p.push(`sort_by=${this.sortBy()}`);
    const y = this.year();
    if (y !== null) {
      const key = type === 'movie' ? 'primary_release_year' : 'first_air_date_year';
      p.push(`${key}=${y}`);
    }
    if (extraParams) p.push(extraParams);
    return p.join('&');
  }

  /** Fetch filtered results from TMDB discover endpoint */
  discover(
    type: 'movie',
    extraParams?: string,
    page?: number,
  ): Observable<TmdbPaginatedResponse<TmdbMovieResult>>;
  discover(
    type: 'tv',
    extraParams?: string,
    page?: number,
  ): Observable<TmdbPaginatedResponse<TmdbTvResult>>;
  discover(
    type: ContentType,
    extraParams?: string,
    page?: number,
  ): Observable<TmdbPaginatedResponse<TmdbContent>>;
  discover(
    type: ContentType,
    extraParams?: string,
    page?: number,
  ): Observable<TmdbPaginatedResponse<TmdbContent>> {
    // Si extraParams ya define sort_by, omitimos el default para evitar duplicados
    const hasSortOverride = extraParams?.includes('sort_by=') ?? false;
    let params = this.buildParams(type, !hasSortOverride);
    if (extraParams) params += '&' + extraParams;
    if (page && page > 1) params += `&page=${page}`;
    return type === 'movie' ? this.tmdb.discoverMovies(params) : this.tmdb.discoverTv(params);
  }

  /** Search movies by text query */
  searchMovies(page?: number): Observable<TmdbPaginatedResponse<TmdbMovieResult>> {
    return this.tmdb.searchMovies(this.query() ?? '', page);
  }
}
