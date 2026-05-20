// src/app/services/tmdb.service.ts
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, forkJoin } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { TranslateService } from './translate.service';
import type {
  TmdbPaginatedResponse,
  TmdbMovieResult,
  TmdbTvResult,
  TmdbContent,
  TmdbCreditsResponse,
  TmdbFullDetail,
  TmdbGenre,
  TmdbVideoResult,
} from '../models/tmdb';

@Injectable({
  providedIn: 'root',
})
export class TmdbService {
  private http = inject(HttpClient);
  private translate = inject(TranslateService);

  private apiUrl = environment.tmdbApiUrl;
  private apiKey = environment.tmdbApiKey;

  /** TMDB language code based on current app language */
  private get tmdbLang(): string {
    return this.translate.lang() === 'es' ? 'es-ES' : 'en-EN';
  }

  private get baseParams(): string {
    return `api_key=${this.apiKey}&language=${this.tmdbLang}`;
  }

  /** Params without language — for search without language bias */
  private get searchParams(): string {
    return `api_key=${this.apiKey}`;
  }

  /** Merge two search responses, deduplicating by ID and preferring primary data */
  private _mergeResults<T extends { id: number }>(
    primary: TmdbPaginatedResponse<T>,
    secondary: TmdbPaginatedResponse<T>,
  ): TmdbPaginatedResponse<T> {
    const seen = new Map<number, T>();

    for (const item of primary.results ?? []) {
      seen.set(item.id, item);
    }

    for (const item of secondary.results ?? []) {
      if (!seen.has(item.id)) {
        seen.set(item.id, item);
      }
    }

    return {
      ...primary,
      results: Array.from(seen.values()),
      total_results: Math.max(primary.total_results ?? 0, secondary.total_results ?? 0),
      total_pages: Math.max(primary.total_pages ?? 1, secondary.total_pages ?? 1),
    };
  }

  getPopularMovies(): Observable<TmdbPaginatedResponse<TmdbMovieResult>> {
    return this.http.get<TmdbPaginatedResponse<TmdbMovieResult>>(
      `${this.apiUrl}/movie/popular?${this.baseParams}`,
    );
  }

  searchMovies(query: string, page?: number): Observable<TmdbPaginatedResponse<TmdbMovieResult>> {
    const pageParam = page && page > 1 ? `&page=${page}` : '';
    const isSpanish = this.tmdbLang === 'es-ES';

    if (isSpanish) {
      return forkJoin({
        spanish: this.http.get<TmdbPaginatedResponse<TmdbMovieResult>>(
          `${this.apiUrl}/search/movie?${this.baseParams}&query=${encodeURIComponent(query)}${pageParam}`,
        ),
        english: this.http.get<TmdbPaginatedResponse<TmdbMovieResult>>(
          `${this.apiUrl}/search/movie?${this.searchParams}&query=${encodeURIComponent(query)}${pageParam}`,
        ),
      }).pipe(map(({ spanish, english }) => this._mergeResults(spanish, english)));
    }

    const url = `${this.apiUrl}/search/movie?${this.baseParams}&query=${encodeURIComponent(query)}${pageParam}`;
    return this.http.get<TmdbPaginatedResponse<TmdbMovieResult>>(url);
  }

  getMovieDetails(id: number): Observable<TmdbFullDetail> {
    return this.http.get<TmdbFullDetail>(`${this.apiUrl}/movie/${id}?${this.baseParams}`);
  }

  getTvDetails(id: number): Observable<TmdbFullDetail> {
    return this.http.get<TmdbFullDetail>(`${this.apiUrl}/tv/${id}?${this.baseParams}`);
  }

  getPopularAnimations(): Observable<TmdbPaginatedResponse<TmdbMovieResult>> {
    return this.http.get<TmdbPaginatedResponse<TmdbMovieResult>>(
      `${this.apiUrl}/discover/movie?${this.baseParams}&sort_by=popularity.desc&with_genres=16`,
    );
  }

  getPopularSeries(): Observable<TmdbPaginatedResponse<TmdbTvResult>> {
    return this.http.get<TmdbPaginatedResponse<TmdbTvResult>>(
      `${this.apiUrl}/tv/popular?${this.baseParams}`,
    );
  }

  getPopularRealityShows(): Observable<TmdbPaginatedResponse<TmdbTvResult>> {
    return this.http.get<TmdbPaginatedResponse<TmdbTvResult>>(
      `${this.apiUrl}/discover/tv?${this.baseParams}&sort_by=popularity.desc&with_genres=10764`,
    );
  }

  getTrendingAll(): Observable<TmdbPaginatedResponse<TmdbContent>> {
    return this.http.get<TmdbPaginatedResponse<TmdbContent>>(
      `${this.apiUrl}/trending/all/week?${this.baseParams}`,
    );
  }

  multiSearch(query: string): Observable<TmdbPaginatedResponse<TmdbContent>> {
    const isSpanish = this.tmdbLang === 'es-ES';

    if (isSpanish) {
      return forkJoin({
        spanish: this.http.get<TmdbPaginatedResponse<TmdbContent>>(
          `${this.apiUrl}/search/multi?${this.baseParams}&query=${encodeURIComponent(query)}&page=1`,
        ),
        english: this.http.get<TmdbPaginatedResponse<TmdbContent>>(
          `${this.apiUrl}/search/multi?${this.searchParams}&query=${encodeURIComponent(query)}&page=1`,
        ),
      }).pipe(map(({ spanish, english }) => this._mergeResults(spanish, english)));
    }

    return this.http.get<TmdbPaginatedResponse<TmdbContent>>(
      `${this.apiUrl}/search/multi?${this.baseParams}&query=${encodeURIComponent(query)}&page=1`,
    );
  }

  getMovieGenres(): Observable<{ genres: TmdbGenre[] }> {
    return this.http.get<{ genres: TmdbGenre[] }>(
      `${this.apiUrl}/genre/movie/list?${this.baseParams}`,
    );
  }

  getTvGenres(): Observable<{ genres: TmdbGenre[] }> {
    return this.http.get<{ genres: TmdbGenre[] }>(
      `${this.apiUrl}/genre/tv/list?${this.baseParams}`,
    );
  }

  discoverMovies(params: string): Observable<TmdbPaginatedResponse<TmdbMovieResult>> {
    return this.http.get<TmdbPaginatedResponse<TmdbMovieResult>>(
      `${this.apiUrl}/discover/movie?${this.baseParams}&${params}`,
    );
  }

  discoverTv(params: string): Observable<TmdbPaginatedResponse<TmdbTvResult>> {
    return this.http.get<TmdbPaginatedResponse<TmdbTvResult>>(
      `${this.apiUrl}/discover/tv?${this.baseParams}&${params}`,
    );
  }

  getMovieCredits(id: number): Observable<TmdbCreditsResponse> {
    return this.http.get<TmdbCreditsResponse>(
      `${this.apiUrl}/movie/${id}/credits?${this.baseParams}`,
    );
  }

  getTvCredits(id: number): Observable<TmdbCreditsResponse> {
    return this.http.get<TmdbCreditsResponse>(`${this.apiUrl}/tv/${id}/credits?${this.baseParams}`);
  }

  getMovieVideos(id: number): Observable<{ results: TmdbVideoResult[] }> {
    return this.http.get<{ results: TmdbVideoResult[] }>(
      `${this.apiUrl}/movie/${id}/videos?${this.baseParams}`,
    );
  }

  getTvVideos(id: number): Observable<{ results: TmdbVideoResult[] }> {
    return this.http.get<{ results: TmdbVideoResult[] }>(
      `${this.apiUrl}/tv/${id}/videos?${this.baseParams}`,
    );
  }

  getMovieFull(id: number): Observable<TmdbFullDetail> {
    return this.http.get<TmdbFullDetail>(
      `${this.apiUrl}/movie/${id}?${this.baseParams}&append_to_response=credits,videos`,
    );
  }

  getTvFull(id: number): Observable<TmdbFullDetail> {
    return this.http.get<TmdbFullDetail>(
      `${this.apiUrl}/tv/${id}?${this.baseParams}&append_to_response=credits,videos`,
    );
  }
}
