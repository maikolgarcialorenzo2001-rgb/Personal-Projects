// src/app/services/tmdb.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, forkJoin } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { TranslateService } from './translate.service';

@Injectable({
  providedIn: 'root',
})
export class TmdbService {
  private apiUrl = environment.tmdbApiUrl;
  private apiKey = environment.tmdbApiKey;

  constructor(
    private http: HttpClient,
    private translate: TranslateService,
  ) {}

  /** Código de idioma de TMDB según el idioma actual de la app */
  private get tmdbLang(): string {
    return this.translate.lang() === 'es' ? 'es-ES' : 'en-EN';
  }

  private get baseParams(): string {
    return `api_key=${this.apiKey}&language=${this.tmdbLang}`;
  }

  /** Parámetros sin language — para búsqueda sin sesgo de idioma */
  private get searchParams(): string {
    return `api_key=${this.apiKey}`;
  }

  /** Fusiona dos respuestas de búsqueda, desduplicando por ID y prefiriendo los datos del primario */
  private _mergeResults(primary: any, secondary: any): any {
    const seen = new Map<number, any>();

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

  // Obtener peliculas populares
  getPopularMovies(): Observable<any> {
    return this.http.get(`${this.apiUrl}/movie/popular?${this.baseParams}`);
  }

  // Buscar pelicula
  searchMovies(query: string, page?: number): Observable<any> {
    const pageParam = page && page > 1 ? `&page=${page}` : '';
    const isSpanish = this.tmdbLang === 'es-ES';

    if (isSpanish) {
      return forkJoin({
        spanish: this.http.get(
          `${this.apiUrl}/search/movie?${this.baseParams}&query=${encodeURIComponent(query)}${pageParam}`,
        ),
        english: this.http.get(
          `${this.apiUrl}/search/movie?${this.searchParams}&query=${encodeURIComponent(query)}${pageParam}`,
        ),
      }).pipe(map(({ spanish, english }) => this._mergeResults(spanish, english)));
    }

    let url = `${this.apiUrl}/search/movie?${this.baseParams}&query=${encodeURIComponent(query)}${pageParam}`;
    return this.http.get(url);
  }

  // Detalles pelicula
  getMovieDetails(id: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/movie/${id}?${this.baseParams}`);
  }

  // Detalles serie
  getTvDetails(id: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/tv/${id}?${this.baseParams}`);
  }

  // Animados populares
  getPopularAnimations(): Observable<any> {
    return this.http.get(
      `${this.apiUrl}/discover/movie?${this.baseParams}&sort_by=popularity.desc&with_genres=16`,
    );
  }

  // Series populares
  getPopularSeries(): Observable<any> {
    return this.http.get(`${this.apiUrl}/tv/popular?${this.baseParams}`);
  }

  // Realities populares
  getPopularRealityShows(): Observable<any> {
    return this.http.get(
      `${this.apiUrl}/discover/tv?${this.baseParams}&sort_by=popularity.desc&with_genres=10764`,
    );
  }

  // ── Trending (mixed content) ──

  getTrendingAll(): Observable<any> {
    return this.http.get(
      `${this.apiUrl}/trending/all/week?${this.baseParams}`,
    );
  }

  // ── Multi-search (para autocomplete) ──

  multiSearch(query: string): Observable<any> {
    const isSpanish = this.tmdbLang === 'es-ES';

    if (isSpanish) {
      return forkJoin({
        spanish: this.http.get(
          `${this.apiUrl}/search/multi?${this.baseParams}&query=${encodeURIComponent(query)}&page=1`,
        ),
        english: this.http.get(
          `${this.apiUrl}/search/multi?${this.searchParams}&query=${encodeURIComponent(query)}&page=1`,
        ),
      }).pipe(map(({ spanish, english }) => this._mergeResults(spanish, english)));
    }

    return this.http.get(
      `${this.apiUrl}/search/multi?${this.baseParams}&query=${encodeURIComponent(query)}&page=1`,
    );
  }

  // ── Genres ──

  getMovieGenres(): Observable<any> {
    return this.http.get(`${this.apiUrl}/genre/movie/list?${this.baseParams}`);
  }

  getTvGenres(): Observable<any> {
    return this.http.get(`${this.apiUrl}/genre/tv/list?${this.baseParams}`);
  }

  // ── Discover (filtered) ──

  discoverMovies(params: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/discover/movie?${this.baseParams}&${params}`);
  }

  discoverTv(params: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/discover/tv?${this.baseParams}&${params}`);
  }

  // ── Credits / Cast ──

  getMovieCredits(id: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/movie/${id}/credits?${this.baseParams}`);
  }

  getTvCredits(id: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/tv/${id}/credits?${this.baseParams}`);
  }

  // ── Videos / Trailers ──

  getMovieVideos(id: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/movie/${id}/videos?${this.baseParams}`);
  }

  getTvVideos(id: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/tv/${id}/videos?${this.baseParams}`);
  }

  // ── Full detail (details + credits + videos en un solo call) ──

  getMovieFull(id: number): Observable<any> {
    return this.http.get(
      `${this.apiUrl}/movie/${id}?${this.baseParams}&append_to_response=credits,videos`,
    );
  }

  getTvFull(id: number): Observable<any> {
    return this.http.get(
      `${this.apiUrl}/tv/${id}?${this.baseParams}&append_to_response=credits,videos`,
    );
  }
}
