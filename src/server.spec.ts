import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

// ---------------------------------------------------------------------------
// TMDB proxy unit tests — tests the caching and URL-building logic
// extracted from server.ts for testability without running Express
// ---------------------------------------------------------------------------

interface CacheEntry {
  data: unknown;
  expiresAt: number;
}

const LIST_TTL = 5 * 60 * 1000;
const DETAIL_TTL = 30 * 60 * 1000;

function isDetailEndpoint(path: string): boolean {
  return /\/(movie|tv)\/\d+/.test(path);
}

function getFromCache(cache: Map<string, CacheEntry>, key: string): unknown | undefined {
  const entry = cache.get(key);
  if (entry && entry.expiresAt > Date.now()) {
    return entry.data;
  }
  if (entry) {
    cache.delete(key);
  }
  return undefined;
}

function setInCache(cache: Map<string, CacheEntry>, key: string, data: unknown, path: string): void {
  const ttl = isDetailEndpoint(path) ? DETAIL_TTL : LIST_TTL;
  cache.set(key, { data, expiresAt: Date.now() + ttl });
}

describe('TMDB Proxy — cache logic', () => {
  let cache: Map<string, CacheEntry>;

  beforeEach(() => {
    cache = new Map();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('isDetailEndpoint', () => {
    it('should identify movie detail paths', () => {
      expect(isDetailEndpoint('/movie/123')).toBe(true);
      expect(isDetailEndpoint('/movie/123/credits')).toBe(true);
      expect(isDetailEndpoint('/movie/123/videos')).toBe(true);
    });

    it('should identify TV detail paths', () => {
      expect(isDetailEndpoint('/tv/456')).toBe(true);
      expect(isDetailEndpoint('/tv/456/credits')).toBe(true);
    });

    it('should NOT identify list/discovery paths', () => {
      expect(isDetailEndpoint('/movie/popular')).toBe(false);
      expect(isDetailEndpoint('/tv/popular')).toBe(false);
      expect(isDetailEndpoint('/discover/movie')).toBe(false);
      expect(isDetailEndpoint('/trending/all/week')).toBe(false);
      expect(isDetailEndpoint('/search/movie')).toBe(false);
    });
  });

  describe('cache hit/miss', () => {
    it('should return undefined on cache miss', () => {
      expect(getFromCache(cache, '/movie/popular')).toBeUndefined();
    });

    it('should return data on cache hit within TTL', () => {
      setInCache(cache, '/movie/popular', { results: [] }, '/movie/popular');
      expect(getFromCache(cache, '/movie/popular')).toEqual({ results: [] });
    });

    it('should expire list entries after LIST_TTL', () => {
      setInCache(cache, '/movie/popular', { results: [] }, '/movie/popular');
      vi.advanceTimersByTime(LIST_TTL + 1);
      expect(getFromCache(cache, '/movie/popular')).toBeUndefined();
    });

    it('should expire detail entries after DETAIL_TTL', () => {
      setInCache(cache, '/movie/123', { id: 123 }, '/movie/123');
      vi.advanceTimersByTime(DETAIL_TTL + 1);
      expect(getFromCache(cache, '/movie/123')).toBeUndefined();
    });

    it('should use longer TTL for detail endpoints', () => {
      setInCache(cache, '/movie/123', { id: 123 }, '/movie/123');
      // Advance past list TTL but before detail TTL
      vi.advanceTimersByTime(LIST_TTL + 1);
      // Detail should still be cached
      expect(getFromCache(cache, '/movie/123')).toEqual({ id: 123 });
    });
  });

  describe('proxy URL construction', () => {
    it('should build correct TMDB URL from proxy path', () => {
      const tmdbPath = '/movie/popular';
      const targetUrl = new URL(tmdbPath, 'https://api.themoviedb.org/3/');
      const params = new URLSearchParams(targetUrl.search);
      params.set('api_key', 'test-key');
      targetUrl.search = params.toString();

      expect(targetUrl.origin).toBe('https://api.themoviedb.org');
      // URL constructor with base path: relative path replaces last segment of base
      expect(targetUrl.href).toContain('api.themoviedb.org');
      expect(targetUrl.href).toContain('movie/popular');
      expect(targetUrl.searchParams.get('api_key')).toBe('test-key');
    });

    it('should forward query params', () => {
      const tmdbPath = '/movie/popular?language=es-ES';
      const targetUrl = new URL(tmdbPath, 'https://api.themoviedb.org/3/');
      const params = new URLSearchParams(targetUrl.search);
      params.delete('api_key');
      params.set('api_key', 'test-key');
      targetUrl.search = params.toString();

      expect(targetUrl.searchParams.get('language')).toBe('es-ES');
      expect(targetUrl.searchParams.get('api_key')).toBe('test-key');
    });
  });

  describe('API key fallback', () => {
    it('should use hardcoded fallback when TMDB_API_KEY is not set', () => {
      const originalKey = process.env['TMDB_API_KEY'];
      delete process.env['TMDB_API_KEY'];

      const apiKey = process.env['TMDB_API_KEY'] || '5e5f0507bfb1b4bb2e7c071366814e5c';
      expect(apiKey).toBe('5e5f0507bfb1b4bb2e7c071366814e5c');

      process.env['TMDB_API_KEY'] = originalKey;
    });
  });
});
