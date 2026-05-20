/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, beforeEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import {
  provideHttpClient,
  withInterceptorsFromDi,
} from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { FilterEngine } from './filter-engine.service';
import { TmdbService } from './tmdb-service';
import type { TmdbPaginatedResponse, TmdbMovieResult } from '../models/tmdb';

const translateMock = {
  lang: () => 'en',
  langChange$: { subscribe: () => ({ unsubscribe: () => undefined }) },
};

describe('FilterEngine — typed returns', () => {
  let filterEngine: FilterEngine;
  let httpMock: HttpTestingController;
  let tmdb: TmdbService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        FilterEngine,
        TmdbService,
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
      ],
      teardown: { destroyAfterEach: true },
    });

    filterEngine = TestBed.inject(FilterEngine);
    httpMock = TestBed.inject(HttpTestingController);
    tmdb = TestBed.inject(TmdbService);

    (tmdb as any).apiUrl = 'https://api.themoviedb.org/3';
    (tmdb as any).apiKey = 'test-key';
    (tmdb as any).translate = translateMock;

    // Flush the constructor-initiated genre requests
    httpMock.expectOne((r) => r.url.includes('genre/movie/list')).flush({ genres: [] });
    httpMock.expectOne((r) => r.url.includes('genre/tv/list')).flush({ genres: [] });
  });

  afterEach(() => httpMock.verify());

  describe('discover', () => {
    it('should return typed Observable for movie type', () => {
      const mockResponse: TmdbPaginatedResponse<TmdbMovieResult> = {
        page: 1, total_pages: 5, total_results: 50,
        results: [{
          id: 1, title: 'Test', overview: '', poster_path: null,
          backdrop_path: null, vote_average: 7, release_date: '2024-01-01',
          genre_ids: [1], original_language: 'en', popularity: 50,
        }],
      };

      let result: TmdbPaginatedResponse<TmdbMovieResult> | undefined;
      filterEngine.discover('movie').subscribe((v) => (result = v));

      const req = httpMock.expectOne((r) => r.url.includes('discover/movie'));
      req.flush(mockResponse);

      expect(result?.results[0].title).toBe('Test');
      expect(result?.page).toBe(1);
    });

    it('should return typed Observable for tv type', () => {
      const mockResponse: TmdbPaginatedResponse<any> = {
        page: 1, total_pages: 3, total_results: 30,
        results: [{ id: 1, name: 'TV Show', overview: '', poster_path: null,
          backdrop_path: null, vote_average: 7, first_air_date: '2024-01-01',
          genre_ids: [1], original_language: 'en', popularity: 50 }],
      };

      let result: any;
      filterEngine.discover('tv').subscribe((v) => (result = v));

      const req = httpMock.expectOne((r) => r.url.includes('discover/tv'));
      req.flush(mockResponse);

      expect(result.results[0].name).toBe('TV Show');
    });
  });

  describe('searchMovies', () => {
    it('should return typed Observable', () => {
      const mockResponse: TmdbPaginatedResponse<TmdbMovieResult> = {
        page: 1, total_pages: 2, total_results: 10,
        results: [{
          id: 2, title: 'Search Hit', overview: '', poster_path: null,
          backdrop_path: null, vote_average: 6, release_date: '2024-01-01',
          genre_ids: [], original_language: 'en', popularity: 30,
        }],
      };

      filterEngine.query.set('test');
      let result: TmdbPaginatedResponse<TmdbMovieResult> | undefined;
      filterEngine.searchMovies().subscribe((v) => (result = v));

      const req = httpMock.expectOne((r) => r.url.includes('search/movie'));
      req.flush(mockResponse);

      expect(result?.results[0].title).toBe('Search Hit');
    });
  });

  describe('buildParams', () => {
    it('should include genre filter when set', () => {
      filterEngine.genreId.set(28);
      const params = filterEngine.buildParams('movie');
      expect(params).toContain('with_genres=28');
    });

    it('should include sort_by by default', () => {
      const params = filterEngine.buildParams('movie');
      expect(params).toContain('sort_by=popularity.desc');
    });

    it('should omit sort_by when includeSort is false', () => {
      const params = filterEngine.buildParams('movie', false);
      expect(params).not.toContain('sort_by=');
    });

    it('should include year filter when set', () => {
      filterEngine.year.set(2024);
      const params = filterEngine.buildParams('movie');
      expect(params).toContain('primary_release_year=2024');
    });

    it('should use first_air_date_year for tv type', () => {
      filterEngine.year.set(2024);
      const params = filterEngine.buildParams('tv');
      expect(params).toContain('first_air_date_year=2024');
    });
  });
});
