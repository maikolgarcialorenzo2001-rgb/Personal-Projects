# Design: Type-Safe Refactor

## Technical Approach

Bottom-up type injection: define TMDB models from actual API consumption patterns → retype service layer → propagate types to consumers via compiler errors → extract shared `ContentPageService` to eliminate 5× PanelState duplication → fix DOM access patterns → polish with ARIA and CSS consolidation. Each PR compiles independently and lands stacked to main.

## Architecture Decisions

| Decision | Options | Tradeoff | Choice |
|---|---|---|---|
| **PanelState abstraction** | Generic interface + service vs base class vs mixin | Base class forces inheritance (rigid); mixin adds complexity for Angular signals; service + interface keeps pages flat and composable | `PanelState<T>` interface + `ContentPageService` (composition over inheritance) |
| **TMDB types location** | Single `models/tmdb.ts` vs separate files per domain | Separate files = better isolation but overkill for ~80 LOC; single file = one import, easy to audit against TMDB API docs | Single `models/tmdb.ts` — types are tightly coupled to one API |
| **Stacked PRs** | One big PR vs 3 stacked | One PR = unreviewable (>800 lines); stacked = each PR <400 lines, independently verifiable, per-PR revert | 3 PRs: A (foundation) → B (core) → C (cleanup) |
| **afterNextRender + ResizeObserver** | Keep dual setTimeout vs single timeout vs ResizeObserver | setTimeout is fragile (timing depends on device speed); ResizeObserver is semantic (observes actual layout) | `afterNextRender` for initial mount + `ResizeObserver` for content-fit check |
| **SSR safety for ViewChild** | `ViewChild` in constructor vs `afterNextRender` guard | `ViewChild` is undefined before hydration; `afterNextRender` already used in series/news pages | Use `afterNextRender` consistently; guard all DOM reads with `typeof window !== 'undefined'` |

## Data Flow

```
TMDB API ──→ HttpClient ──→ TmdbService<T> ──→ FilterEngine.discover<T>()
                                                       │
                     ┌─────────────────────────────────┘
                     ▼
              ContentPageService.loadPanel<T>()
                     │
                     ▼
              Page Component (movies/series/anime/...)
              PanelState<T> { results: T[], page, totalPages, loadingMore }
                     │
                     ▼
              MoviesPanel @Input() movies: T[]
                     │
                     ▼
              MoviesCard @Input() movie: T
```

Typing changes the compile-time guarantees but not the runtime data flow. The TMDB API returns the same JSON; TypeScript now validates the shape.

## File Changes

### PR A — Foundation (models + services)

| File | Action | Description |
|---|---|---|
| `src/app/models/tmdb.ts` | Create | TMDB response types: `TmdbPaginatedResponse<T>`, `TmdbMovieResult`, `TmdbTvResult`, `TmdbGenre`, `TmdbCastMember`, `TmdbCrewMember`, `TmdbCreditsResponse`, `TmdbVideoResult`, `TmdbFullDetail`, `TmdbContent` union |
| `src/app/models/user.ts` | Modify | Replace `User` with `Profile` (moved from supabase.service), drop `password`/`terms` |
| `src/app/models/movie-card.ts` | Modify | Add `@deprecated` comment — dead code |
| `src/app/services/tmdb-service.ts` | Modify | Retype all 15 methods: `Observable<any>` → `Observable<TmdbPaginatedResponse<TmdbMovieResult>>` etc. |
| `src/app/services/filter-engine.service.ts` | Modify | Retype `discover()` → `Observable<TmdbPaginatedResponse<T>>`, `searchMovies()` → same |
| `src/app/services/supabase.service.ts` | Modify | Remove `Profile` export (now in models/user.ts), retype `onAuthStateChange` session param |

### PR B — Core Refactor (components + abstraction)

| File | Action | Description |
|---|---|---|
| `src/app/services/content-page.service.ts` | Create | `ContentPageService` with `loadPanel<T>()`, `loadAllPanels()`, `loadMorePanel()`, `resetAllPanels()`, signal triplet, `cancel$`/`destroy$` |
| `src/app/pages/movies/movies.ts` | Modify | Use `ContentPageService`, retype `PanelState` → `PanelState<TmdbMovieResult>` |
| `src/app/pages/series/series.ts` | Modify | Same pattern |
| `src/app/pages/anime/anime.ts` | Modify | Same + `original_language === 'ja'` filter preserved |
| `src/app/pages/cartoons/cartoons.ts` | Modify | Same pattern |
| `src/app/pages/news/new.ts` | Modify | Same pattern |
| `src/app/pages/home/home.ts` | Modify | Retype all `any` → `TmdbContent`, `TmdbCreditsResponse`, etc. |
| `src/app/pages/open-trailer/open-trailer.ts` | Modify | Retype `item`, `cast`, `crew`, `videos` |
| `src/app/components/movies-panel/movies-panel.ts` | Modify | `@Input() movies: TmdbMovieResult[]`, `@ViewChild('scrollRow')`, `afterNextRender` + `ResizeObserver` |
| `src/app/components/movies-panel/movies-panel.html` | Modify | Add `#scrollRow` template ref |
| `src/app/components/movies-card/movies-card.ts` | Modify | `@Input() movie: TmdbContent`, type `playMovie`/`toggleList` params |
| `src/app/components/filter-bar/filter-bar.ts` | Modify | `suggestions: TmdbContent[]`, `@ViewChild('searchField')`, `@ViewChildren` for dropdowns, `_debounceTimer: ReturnType<typeof setTimeout>` |

### PR C — Cleanup (ARIA + polish)

| File | Action | Description |
|---|---|---|
| `src/app/components/filter-bar/filter-bar.html` | Modify | `aria-label` on search, `role`/`aria-expanded` on dropdowns, fix `$any` cast |
| `src/app/pages/settings/settings.html` | Modify | Fix `$any` cast |
| `src/styles.css` | Modify | Add `@keyframes fadeUp`, `prefers-reduced-motion` global rule |
| `src/app/components/filter-bar/filter-bar.css` | Modify | Remove duplicate `fadeUp` |
| `src/app/pages/login/login.css` | Modify | Remove duplicate `fadeUp` |
| `src/app/pages/terms/terms.css` | Modify | Remove duplicate `fadeUp` |
| `src/app/pages/create-account/create-account.css` | Modify | Remove duplicate `fadeUp` |
| `src/app/pages/forgot-password/forgot-password.css` | Modify | Remove duplicate `fadeUp` |
| `src/app/pages/login/login.ts` | Modify | Type catch-clause `error: unknown`, add `DestroyRef` for timer |
| `src/app/pages/create-account/create-account.ts` | Modify | Same + `DestroyRef` |
| `src/app/pages/forgot-password/forgot-password.ts` | Modify | Type catch-clause errors |
| `src/app/pages/edit-profile/edit-profile.ts` | Modify | Type catch-clause + `DestroyRef` |
| `src/app/pages/settings/settings.ts` | Modify | `DestroyRef` for toast timer |
| `src/app/services/form-service.ts` | Modify | `formData: T | null`, generic `setFormData<T>(data: T)` |

## Interfaces / Contracts

```typescript
// models/tmdb.ts — core types derived from actual API consumption
export interface TmdbPaginatedResponse<T> {
  results: T[];
  page: number;
  total_pages: number;
  total_results: number;
}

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

export type TmdbContent = TmdbMovieResult | TmdbTvResult;

export interface TmdbGenre { id: number; name: string; }

export interface TmdbCastMember { id: number; name: string; character: string; profile_path: string | null; }
export interface TmdbCrewMember { id: number; name: string; job: string; department: string; }
export interface TmdbCreditsResponse { cast: TmdbCastMember[]; crew: TmdbCrewMember[]; }

export interface TmdbVideoResult { key: string; site: string; type: string; name: string; }

// Full detail combines detail + credits + videos (from append_to_response)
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
}

// services/content-page.service.ts
export interface PanelState<T> {
  results: T[];
  page: number;
  totalPages: number;
  loadingMore: boolean;
}
```

## Testing Strategy

| Layer | What to Test | Approach |
|---|---|---|
| Type-check | `npx tsc --noEmit` passes with zero errors | Run after each PR; compiler is the primary test for retyping |
| Unit | `TmdbService` methods return typed observables | Existing `tmdb-service.spec.ts` — update mock responses to match new types |
| Unit | `ContentPageService` loadPanel/loadMore/reset | New spec file; mock `TmdbService` with typed responses |
| Unit | `MoviesPanel` auto-load with ResizeObserver | Update `movies-panel.spec.ts` — mock ResizeObserver |
| Unit | `FilterBar` ViewChild refs | Update spec — verify `@ViewChild` replaces querySelector |
| Component | All 5 pages compile and render with typed panels | Existing page specs — no behavior change, just type updates |
| Format | `npx prettier --check` passes | Run after each PR |

## Migration / Rollout

1. **PR A (Foundation)**: Create types → retype services → run `npx tsc --noEmit` to surface all consumer errors → fix consumers in same PR → verify compilation → merge
2. **PR B (Core)**: Extract `ContentPageService` → apply to 5 pages → fix ViewChild/ResizeObserver → run type-check + tests → merge
3. **PR C (Cleanup)**: Add ARIA → consolidate CSS → type catch-clauses → `DestroyRef` cleanup → run type-check + tests → merge

Each PR is independently revertible. PR B depends on PR A types. PR C depends on PR B structure.

## Open Questions

- [ ] Should `TmdbFullDetail` use a discriminated union (`TmdbMovieFullDetail | TmdbTvFullDetail`) instead of optional fields? Current approach is simpler but loses exhaustiveness.
- [ ] `ContentPageService` as injectable service vs abstract class: service requires passing panel state objects as params; abstract class gives direct `this.popular` access. Tradeoff: composition flexibility vs less boilerplate in pages.
