/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import {
  provideHttpClient,
  withInterceptorsFromDi,
} from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TmdbService } from './tmdb-service';
import type {
  TmdbPaginatedResponse,
  TmdbMovieResult,
  TmdbTvResult,
  TmdbCreditsResponse,
  TmdbFullDetail,
  TmdbGenre,
  TmdbVideoResult,
} from '../models/tmdb';

// Minimal TranslateService mock
const translateMock = {
  lang: () => 'en',
  langChange$: { subscribe: () => ({ unsubscribe: () => undefined }) },
};

describe('TmdbService — typed responses (proxy URLs)', () => {
  let service: TmdbService;
  let httpMock: HttpTestingController;
  const proxyUrl = '/api/tmdb';

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        TmdbService,
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
      ],
    });

    service = TestBed.inject(TmdbService);
    httpMock = TestBed.inject(HttpTestingController);

    // Patch private properties (environment is sealed at build time)
    (service as any).proxyUrl = proxyUrl;
    (service as any).translate = translateMock;
  });

  afterEach(() => httpMock.verify());

  // Helper: expect request and flush typed data
  function expectAndFlush<T>(
    method: () => any,
    urlMatch: string,
    data: T,
  ): T {
    let result: T | undefined;
    method().subscribe((v: T) => (result = v));
    const req = httpMock.expectOne((req) => req.url.includes(urlMatch));
    req.flush(data as Record<string, unknown>);
    return result!;
  }

  describe('getPopularMovies', () => {
    it('should return TmdbPaginatedResponse<TmdbMovieResult>', () => {
      const mockResponse: TmdbPaginatedResponse<TmdbMovieResult> = {
        page: 1,
        total_pages: 50,
        total_results: 1000,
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
      const result = expectAndFlush(
        () => service.getPopularMovies(),
        'movie/popular',
        mockResponse,
      );
      expect(result.results[0].title).toBe('Test Movie');
      expect(result.page).toBe(1);
    });
  });

  describe('searchMovies', () => {
    it('should return TmdbPaginatedResponse<TmdbMovieResult>', () => {
      const mockResponse: TmdbPaginatedResponse<TmdbMovieResult> = {
        page: 1,
        total_pages: 10,
        total_results: 100,
        results: [
          {
            id: 2,
            title: 'Search Result',
            overview: '',
            poster_path: null,
            backdrop_path: null,
            vote_average: 6.0,
            release_date: '2024-06-01',
            genre_ids: [],
            original_language: 'en',
            popularity: 50,
          },
        ],
      };
      const result = expectAndFlush(
        () => service.searchMovies('test'),
        'search/movie',
        mockResponse,
      );
      expect(result.results[0].title).toBe('Search Result');
    });
  });

  describe('getMovieDetails', () => {
    it('should return TmdbFullDetail', () => {
      const mockDetail: TmdbFullDetail = {
        id: 1,
        title: 'Detail Movie',
        overview: 'Full overview',
        poster_path: '/poster.jpg',
        backdrop_path: '/backdrop.jpg',
        vote_average: 8.0,
        genres: [{ id: 1, name: 'Action' }],
        runtime: 120,
      };
      const result = expectAndFlush(
        () => service.getMovieDetails(1),
        'movie/1',
        mockDetail,
      );
      expect(result.title).toBe('Detail Movie');
      expect(result.runtime).toBe(120);
    });
  });

  describe('getTvDetails', () => {
    it('should return TmdbFullDetail', () => {
      const mockDetail: TmdbFullDetail = {
        id: 10,
        name: 'TV Series',
        overview: 'TV overview',
        poster_path: null,
        backdrop_path: null,
        vote_average: 7.0,
        genres: [{ id: 2, name: 'Drama' }],
        episode_run_time: [45],
      };
      const result = expectAndFlush(
        () => service.getTvDetails(10),
        'tv/10',
        mockDetail,
      );
      expect(result.name).toBe('TV Series');
    });
  });

  describe('getPopularAnimations', () => {
    it('should return TmdbPaginatedResponse<TmdbMovieResult>', () => {
      const mockResponse: TmdbPaginatedResponse<TmdbMovieResult> = {
        page: 1, total_pages: 5, total_results: 50,
        results: [{
          id: 3, title: 'Animation', overview: '', poster_path: null,
          backdrop_path: null, vote_average: 7, release_date: '2024-01-01',
          genre_ids: [16], original_language: 'en', popularity: 80,
        }],
      };
      const result = expectAndFlush(
        () => service.getPopularAnimations(),
        'discover/movie',
        mockResponse,
      );
      expect(result.results[0].genre_ids).toContain(16);
    });
  });

  describe('getPopularSeries', () => {
    it('should return TmdbPaginatedResponse<TmdbTvResult>', () => {
      const mockResponse: TmdbPaginatedResponse<TmdbTvResult> = {
        page: 1, total_pages: 5, total_results: 50,
        results: [{
          id: 4, name: 'Series', overview: '', poster_path: null,
          backdrop_path: null, vote_average: 8, first_air_date: '2024-01-01',
          genre_ids: [1], original_language: 'en', popularity: 90,
        }],
      };
      const result = expectAndFlush(
        () => service.getPopularSeries(),
        'tv/popular',
        mockResponse,
      );
      expect(result.results[0].name).toBe('Series');
    });
  });

  describe('getPopularRealityShows', () => {
    it('should return TmdbPaginatedResponse<TmdbTvResult>', () => {
      const mockResponse: TmdbPaginatedResponse<TmdbTvResult> = {
        page: 1, total_pages: 3, total_results: 30,
        results: [{
          id: 5, name: 'Reality Show', overview: '', poster_path: null,
          backdrop_path: null, vote_average: 5, first_air_date: '2024-01-01',
          genre_ids: [10764], original_language: 'en', popularity: 40,
        }],
      };
      const result = expectAndFlush(
        () => service.getPopularRealityShows(),
        'discover/tv',
        mockResponse,
      );
      expect(result.results[0].genre_ids).toContain(10764);
    });
  });

  describe('getTrendingAll', () => {
    it('should return TmdbPaginatedResponse with mixed content', () => {
      const mockResponse: TmdbPaginatedResponse<any> = {
        page: 1, total_pages: 2, total_results: 20,
        results: [
          { id: 1, title: 'Movie', media_type: 'movie' },
          { id: 2, name: 'Series', media_type: 'tv' },
        ],
      };
      const result = expectAndFlush(
        () => service.getTrendingAll(),
        'trending/all/week',
        mockResponse,
      );
      expect(result.results).toHaveLength(2);
    });
  });

  describe('multiSearch', () => {
    it('should return TmdbPaginatedResponse with mixed content', () => {
      const mockResponse: TmdbPaginatedResponse<any> = {
        page: 1, total_pages: 1, total_results: 5,
        results: [{ id: 1, title: 'Result', media_type: 'movie' }],
      };
      const result = expectAndFlush(
        () => service.multiSearch('query'),
        'search/multi',
        mockResponse,
      );
      expect(result.results[0].title).toBe('Result');
    });
  });

  describe('getMovieGenres', () => {
    it('should return { genres: TmdbGenre[] }', () => {
      const mockResponse: { genres: TmdbGenre[] } = {
        genres: [
          { id: 1, name: 'Action' },
          { id: 2, name: 'Comedy' },
        ],
      };
      const result = expectAndFlush(
        () => service.getMovieGenres(),
        'genre/movie/list',
        mockResponse,
      );
      expect(result.genres).toHaveLength(2);
      expect(result.genres[0].name).toBe('Action');
    });
  });

  describe('getTvGenres', () => {
    it('should return { genres: TmdbGenre[] }', () => {
      const mockResponse: { genres: TmdbGenre[] } = {
        genres: [{ id: 10, name: 'Drama' }],
      };
      const result = expectAndFlush(
        () => service.getTvGenres(),
        'genre/tv/list',
        mockResponse,
      );
      expect(result.genres[0].name).toBe('Drama');
    });
  });

  describe('discoverMovies', () => {
    it('should return TmdbPaginatedResponse<TmdbMovieResult>', () => {
      const mockResponse: TmdbPaginatedResponse<TmdbMovieResult> = {
        page: 1, total_pages: 10, total_results: 100,
        results: [{
          id: 6, title: 'Discovered', overview: '', poster_path: null,
          backdrop_path: null, vote_average: 7, release_date: '2024-01-01',
          genre_ids: [1], original_language: 'en', popularity: 60,
        }],
      };
      const result = expectAndFlush(
        () => service.discoverMovies('with_genres=1'),
        'discover/movie',
        mockResponse,
      );
      expect(result.results[0].title).toBe('Discovered');
    });
  });

  describe('discoverTv', () => {
    it('should return TmdbPaginatedResponse<TmdbTvResult>', () => {
      const mockResponse: TmdbPaginatedResponse<TmdbTvResult> = {
        page: 1, total_pages: 10, total_results: 100,
        results: [{
          id: 7, name: 'TV Discovered', overview: '', poster_path: null,
          backdrop_path: null, vote_average: 7, first_air_date: '2024-01-01',
          genre_ids: [1], original_language: 'en', popularity: 60,
        }],
      };
      const result = expectAndFlush(
        () => service.discoverTv('with_genres=1'),
        'discover/tv',
        mockResponse,
      );
      expect(result.results[0].name).toBe('TV Discovered');
    });
  });

  describe('getMovieCredits', () => {
    it('should return TmdbCreditsResponse', () => {
      const mockCredits: TmdbCreditsResponse = {
        cast: [{ id: 1, name: 'Actor', character: 'Hero', profile_path: '/actor.jpg' }],
        crew: [{ id: 2, name: 'Director', job: 'Director', department: 'Directing' }],
      };
      const result = expectAndFlush(
        () => service.getMovieCredits(1),
        'movie/1/credits',
        mockCredits,
      );
      expect(result.cast[0].name).toBe('Actor');
      expect(result.crew[0].job).toBe('Director');
    });
  });

  describe('getTvCredits', () => {
    it('should return TmdbCreditsResponse', () => {
      const mockCredits: TmdbCreditsResponse = {
        cast: [{ id: 3, name: 'TV Actor', character: 'Lead', profile_path: null }],
        crew: [],
      };
      const result = expectAndFlush(
        () => service.getTvCredits(10),
        'tv/10/credits',
        mockCredits,
      );
      expect(result.cast[0].name).toBe('TV Actor');
    });
  });

  describe('getMovieVideos', () => {
    it('should return { results: TmdbVideoResult[] }', () => {
      const mockVideos: { results: TmdbVideoResult[] } = {
        results: [
          { key: 'abc123', site: 'YouTube', type: 'Trailer', name: 'Official Trailer' },
        ],
      };
      const result = expectAndFlush(
        () => service.getMovieVideos(1),
        'movie/1/videos',
        mockVideos,
      );
      expect(result.results[0].key).toBe('abc123');
    });
  });

  describe('getTvVideos', () => {
    it('should return { results: TmdbVideoResult[] }', () => {
      const mockVideos: { results: TmdbVideoResult[] } = {
        results: [
          { key: 'xyz789', site: 'YouTube', type: 'Teaser', name: 'Teaser' },
        ],
      };
      const result = expectAndFlush(
        () => service.getTvVideos(10),
        'tv/10/videos',
        mockVideos,
      );
      expect(result.results[0].key).toBe('xyz789');
    });
  });

  describe('getMovieFull', () => {
    it('should return TmdbFullDetail with credits and videos', () => {
      const mockFull: TmdbFullDetail = {
        id: 1,
        title: 'Full Movie',
        overview: 'Complete overview',
        poster_path: null,
        backdrop_path: null,
        vote_average: 8.5,
        genres: [{ id: 1, name: 'Action' }],
        runtime: 150,
        credits: {
          cast: [{ id: 1, name: 'Star', character: 'Hero', profile_path: null }],
          crew: [{ id: 2, name: 'Director', job: 'Director', department: 'Directing' }],
        },
        videos: {
          results: [{ key: 'vid1', site: 'YouTube', type: 'Trailer', name: 'Trailer' }],
        },
      };
      const result = expectAndFlush(
        () => service.getMovieFull(1),
        'movie/1',
        mockFull,
      );
      expect(result.title).toBe('Full Movie');
      expect(result.credits?.cast[0].name).toBe('Star');
      expect(result.videos?.results[0].key).toBe('vid1');
    });
  });

  describe('getTvFull', () => {
    it('should return TmdbFullDetail with credits and videos', () => {
      const mockFull: TmdbFullDetail = {
        id: 10,
        name: 'Full Series',
        overview: 'Complete TV overview',
        poster_path: null,
        backdrop_path: null,
        vote_average: 9.0,
        genres: [{ id: 2, name: 'Drama' }],
        created_by: [{ name: 'Creator' }],
        credits: {
          cast: [{ id: 5, name: 'TV Star', character: 'Lead', profile_path: null }],
          crew: [],
        },
        videos: {
          results: [{ key: 'tvvid', site: 'YouTube', type: 'Trailer', name: 'Trailer' }],
        },
      };
      const result = expectAndFlush(
        () => service.getTvFull(10),
        'tv/10',
        mockFull,
      );
      expect(result.name).toBe('Full Series');
      expect(result.created_by?.[0].name).toBe('Creator');
    });
  });

  describe('proxy URL construction', () => {
    it('should use /api/tmdb proxy URL, not direct TMDB URL', () => {
      let result: any;
      service.getPopularMovies().subscribe((v) => (result = v));
      const req = httpMock.expectOne((r) => r.url.startsWith('/api/tmdb'));
      req.flush({ page: 1, results: [], total_pages: 1, total_results: 0 });
      expect(req.request.url).toContain('/api/tmdb');
      expect(req.request.url).not.toContain('api.themoviedb.org');
      expect(req.request.url).not.toContain('api_key');
    });

    it('should NOT include api_key in any request', () => {
      let result: any;
      service.getMovieDetails(42).subscribe((v) => (result = v));
      const req = httpMock.expectOne((r) => r.url.includes('movie/42'));
      req.flush({ id: 42, title: 'Test' });
      expect(req.request.url).not.toContain('api_key');
    });
  });
});
