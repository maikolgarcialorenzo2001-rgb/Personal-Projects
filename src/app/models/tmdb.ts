/**
 * TMDB API response types.
 * Derived from actual API consumption patterns in the Movies-App.
 * Single file — types are tightly coupled to one API.
 */

/** Generic paginated response wrapper used by all TMDB list endpoints */
export interface TmdbPaginatedResponse<T> {
  results: T[];
  page: number;
  total_pages: number;
  total_results: number;
}

/** Movie result from discover/search/list endpoints */
export interface TmdbMovieResult {
  id: number;
  title: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  vote_average: number;
  release_date: string;
  genre_ids: number[];
  original_language: string;
  media_type?: 'movie';
  popularity: number;
}

/** TV series result from discover/search/list endpoints */
export interface TmdbTvResult {
  id: number;
  name: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  vote_average: number;
  first_air_date: string;
  genre_ids: number[];
  original_language: string;
  media_type?: 'tv';
  popularity: number;
}

/** Union type for any content returned by TMDB (movie or TV) */
export type TmdbContent = TmdbMovieResult | TmdbTvResult;

/** Genre returned by /genre/{movie|tv}/list */
export interface TmdbGenre {
  id: number;
  name: string;
}

/** Cast member from /{movie|tv}/{id}/credits */
export interface TmdbCastMember {
  id: number;
  name: string;
  character: string;
  profile_path: string | null;
}

/** Crew member from /{movie|tv}/{id}/credits */
export interface TmdbCrewMember {
  id: number;
  name: string;
  job: string;
  department: string;
}

/** Credits response from /{movie|tv}/{id}/credits */
export interface TmdbCreditsResponse {
  cast: TmdbCastMember[];
  crew: TmdbCrewMember[];
}

/** Video/trailer result from /{movie|tv}/{id}/videos */
export interface TmdbVideoResult {
  key: string;
  site: string;
  type: string;
  name: string;
}

/**
 * Full detail response (from append_to_response=credits,videos).
 * Uses optional fields rather than discriminated union for simplicity.
 */
export interface TmdbFullDetail {
  id: number;
  title?: string;
  name?: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  vote_average: number;
  genres: TmdbGenre[];
  credits?: TmdbCreditsResponse;
  videos?: { results: TmdbVideoResult[] };
  runtime?: number;
  episode_run_time?: number[];
  created_by?: { name: string }[];
  tagline?: string;
  /** Media type — present when returned from trending/multi-search */
  media_type?: 'movie' | 'tv';
  /** Release date for movies */
  release_date?: string;
  /** First air date for TV shows */
  first_air_date?: string;
  /** Original language code */
  original_language?: string;
  /** Genre IDs (for list views) */
  genre_ids?: number[];
  /** Popularity score */
  popularity?: number;
}
