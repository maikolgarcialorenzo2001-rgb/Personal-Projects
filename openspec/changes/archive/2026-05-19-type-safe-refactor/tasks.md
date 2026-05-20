# Tasks: Type-Safe Refactor

## Review Workload Forecast

Decision needed before apply: Yes
Chained PRs recommended: Yes
Chain strategy: stacked-to-main
400-line budget risk: Medium

## Phase 1 — PR A: Foundation (models + services)

- [x] 1.1 Create `src/app/models/tmdb.ts` — all TMDB types (TmdbPaginatedResponse, TmdbMovieResult, TmdbTvResult, TmdbContent, TmdbGenre, TmdbCastMember, TmdbCrewMember, TmdbCreditsResponse, TmdbVideoResult, TmdbFullDetail)
- [x] 1.2 Modify `src/app/models/user.ts` — merge Profile interface, drop unused fields (password, terms)
- [x] 1.3 Add `@deprecated` comment to `src/app/models/movie-card.ts`
- [x] 1.4 Modify `src/app/services/tmdb-service.ts` — retype all 15 methods: `Observable<any>` → `Observable<TmdbPaginatedResponse<T>>` etc.
- [x] 1.5 Modify `src/app/services/filter-engine.service.ts` — retype `discover()` and `searchMovies()` returns
- [x] 1.6 Modify `src/app/services/supabase.service.ts` — remove Profile export, type `onAuthStateChange` session param
- [x] 1.7 Update `tmdb-service.spec.ts` — update mock responses to match new typed interfaces
- [x] 1.8 Verify: `npx tsc --noEmit` passes with zero errors

## Phase 2 — PR B: Core Refactor (abstraction + components)

- [x] 2.1 Create `src/app/services/content-page.service.ts` — `PanelState<T>` interface + injectable `ContentPageService` with loadPanel/loadMore/reset
- [x] 2.2 Refactor 5 pages (movies, series, anime, cartoons, news) — use ContentPageService, retype panels to `PanelState<TmdbMovieResult>` / `PanelState<TmdbTvResult>`
- [x] 2.3 Retype `movies-panel.ts` — typed `@Input() movies: MovieCardData[]`, `@ViewChild('scrollRow')`, `afterNextRender` + `ResizeObserver` for autoload
- [x] 2.4 Add `#scrollRow` template ref to `movies-panel.html`
- [x] 2.5 Retype `movies-card.ts` — `@Input() movie: MovieCardData`, type `playMovie`/`toggleList` params
- [x] 2.6 Retype `filter-bar.ts` — typed `suggestions: TmdbContent[]`, `@ViewChild('searchField')`, `@ViewChildren` dropdowns, `_debounceTimer: ReturnType<typeof setTimeout>`
- [x] 2.7 Retype `home.ts` — all `any` → TmdbContent, TmdbCreditsResponse, TmdbVideoResult
- [x] 2.8 Retype `open-trailer.ts` — type item, cast, crew, videos refs
- [x] 2.9 Verify: `npx ng build` passes + ContentPageService tests pass (8/8)

## Phase 3 — PR C: Cleanup (ARIA + polish)

- [x] 3.1 Add ARIA to `filter-bar.html` — `aria-label` on search input, `role`/`aria-expanded` on dropdown toggles
- [x] 3.2 Fix `$any` casts in `filter-bar.html` and `settings.html`
- [x] 3.3 Consolidate `@keyframes fadeUp` into `src/styles.css`, remove from 5 component CSS files
- [x] 3.4 Add global `prefers-reduced-motion` rule to `src/styles.css`
- [x] 3.5 Type `catch(err: unknown)` in login, create-account, forgot-password, edit-profile
- [x] 3.6 Type `FormService` with generic `FormData<T>`
- [x] 3.7 Add `DestroyRef` cleanup for timers in login, create-account, settings, edit-profile
- [x] 3.8 Verify: `npx ng build` passes + all tests pass
