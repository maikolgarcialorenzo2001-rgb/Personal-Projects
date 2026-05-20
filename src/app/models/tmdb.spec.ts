import { describe, it, expectTypeOf } from 'vitest';
import type {
  TmdbPaginatedResponse,
  TmdbMovieResult,
  TmdbTvResult,
  TmdbContent,
  TmdbCastMember,
  TmdbCrewMember,
  TmdbCreditsResponse,
  TmdbFullDetail,
} from './tmdb';

describe('TMDB Types', () => {
  it('TmdbPaginatedResponse should have correct shape', () => {
    const sample: TmdbPaginatedResponse<TmdbMovieResult> = {
      results: [],
      page: 1,
      total_pages: 10,
      total_results: 100,
    };
    expectTypeOf(sample.results).toEqualTypeOf<TmdbMovieResult[]>();
    expectTypeOf(sample.page).toBeNumber();
    expectTypeOf(sample.total_pages).toBeNumber();
    expectTypeOf(sample.total_results).toBeNumber();
  });

  it('TmdbMovieResult should have all required fields', () => {
    const movie: TmdbMovieResult = {
      id: 1,
      title: 'Test Movie',
      overview: 'A test movie',
      poster_path: '/path.jpg',
      backdrop_path: null,
      vote_average: 7.5,
      release_date: '2024-01-01',
      genre_ids: [1, 2],
      original_language: 'en',
      popularity: 100,
    };
    expectTypeOf(movie.id).toBeNumber();
    expectTypeOf(movie.title).toBeString();
    expectTypeOf(movie.poster_path).toEqualTypeOf<string | null>();
    expectTypeOf(movie.media_type).toEqualTypeOf<'movie' | undefined>();
  });

  it('TmdbTvResult should have all required fields', () => {
    const tv: TmdbTvResult = {
      id: 1,
      name: 'Test Series',
      overview: 'A test series',
      poster_path: null,
      backdrop_path: '/backdrop.jpg',
      vote_average: 8.0,
      first_air_date: '2024-01-01',
      genre_ids: [1],
      original_language: 'en',
      popularity: 50,
    };
    expectTypeOf(tv.name).toBeString();
    expectTypeOf(tv.first_air_date).toBeString();
    expectTypeOf(tv.media_type).toEqualTypeOf<'tv' | undefined>();
  });

  it('TmdbContent should accept either movie or tv result', () => {
    const movie: TmdbContent = {
      id: 1, title: 'Movie', overview: '', poster_path: null,
      backdrop_path: null, vote_average: 0, release_date: '2024-01-01',
      genre_ids: [], original_language: 'en', popularity: 0,
    };
    const tv: TmdbContent = {
      id: 2, name: 'Series', overview: '', poster_path: null,
      backdrop_path: null, vote_average: 0, first_air_date: '2024-01-01',
      genre_ids: [], original_language: 'en', popularity: 0,
    };
    expectTypeOf(movie).toMatchTypeOf<TmdbContent>();
    expectTypeOf(tv).toMatchTypeOf<TmdbContent>();
  });

  it('TmdbCreditsResponse should have cast and crew arrays', () => {
    const credits: TmdbCreditsResponse = {
      cast: [{ id: 1, name: 'Actor', character: 'Role', profile_path: null }],
      crew: [{ id: 2, name: 'Director', job: 'Director', department: 'Directing' }],
    };
    expectTypeOf(credits.cast).toEqualTypeOf<TmdbCastMember[]>();
    expectTypeOf(credits.crew).toEqualTypeOf<TmdbCrewMember[]>();
  });

  it('TmdbFullDetail should support optional fields', () => {
    const detail: TmdbFullDetail = {
      id: 1,
      overview: 'Overview',
      poster_path: null,
      backdrop_path: null,
      vote_average: 7.0,
      genres: [{ id: 1, name: 'Action' }],
      title: 'Movie Title',
      credits: { cast: [], crew: [] },
      videos: { results: [{ key: 'abc123', site: 'YouTube', type: 'Trailer', name: 'Official Trailer' }] },
      runtime: 120,
    };
    expectTypeOf(detail.title).toEqualTypeOf<string | undefined>();
    expectTypeOf(detail.credits).toEqualTypeOf<TmdbCreditsResponse | undefined>();
    expectTypeOf(detail.runtime).toEqualTypeOf<number | undefined>();
  });
});
