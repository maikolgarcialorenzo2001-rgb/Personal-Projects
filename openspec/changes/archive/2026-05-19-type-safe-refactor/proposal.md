# Proposal: Type-Safe Refactor

## Intent

Eliminate all `any` types, Dead model code, querySelector DOM queries, setTimeout timing hacks, missing ARIA, and duplicate CSS animations. Establish a type foundation (TMDB models + typed services) that enables future feature reorg and content-page abstraction.

## Scope

### In Scope — 3 Stacked PRs

| PR | Focus | Items |
|----|-------|-------|
| **A — Foundation** | TMDB models + retype services | Create `models/tmdb.ts`, retype `TmdbService` + `FilterEngine`, move `Profile` into `models/user.ts`, deprecate `movie-card.ts` |
| **B — Core Refactor** | PanelState<T> + ViewChild + timeout fixes | `PanelState<T>` generic + extract `ContentPageService`, retype 5 page components + movies-panel + movies-card + filter-bar, replace `querySelector` with `@ViewChild`/`@ViewChildren`, fix dual setTimeout in movies-panel with `afterNextRender`+`ResizeObserver` |
| **C — Cleanup** | ARIA + $any + fadeUp + error typing + animations | Add ARIA to search input/dropdowns/loading spinners, fix `$any` casts in templates, consolidate `fadeUp` keyframes, type catch-clause errors in 5 pages, type `FormService` + `SupabaseService` session, add `DestroyRef` cleanup for timers |

### Out of Scope

- Feature/domain folder restructure (`core/`/`shared/`/`features/`) — deferred to future change
- Angular animations library — current CSS animations stay
- ToastService abstraction — timer cleanup only (DestroyRef), no new service
- Keyboard navigation for modals — only minimum viable ARIA attributes

## Capabilities

### New Capabilities

None. Pure refactor — no new user-facing behavior.

### Modified Capabilities

None. No spec-level requirements change.

## Approach

**Types-first, bottom-up.** PR A models → PR B consumers → PR C polish. Each PR compiles independently, lands stacked to main, and is reviewable in ≤60 min.

1. Define `TMDB.*` types from actual API shapes consumed across the app
2. Retype `TmdbService` → compiler errors surface every `any` consumer
3. Extract `PanelState<T>` → remove 5x duplicate boilerplate
4. Fix `querySelector` + `setTimeout` + `$any` per exploration findings
5. Layer on ARIA + animation consolidation last (zero regression risk)

## Affected Areas

| Area | Impact | Description |
|------|--------|-------------|
| `src/app/models/tmdb.ts` | **New** | TMDB API response types (~80 lines) |
| `src/app/models/user.ts` | Modified | Move `Profile` in, drop unused fields |
| `src/app/models/movie-card.ts` | Deprecated | Dead code, mark for removal |
| `src/app/services/tmdb-service.ts` | Modified | Retype all `Observable<any>` → `Observable<TMDB.*>` |
| `src/app/services/filter-engine.service.ts` | Modified | Retype return types |
| `src/app/services/form-service.ts` | Modified | Generic `FormData<T>` |
| `src/app/services/supabase.service.ts` | Modified | Type `session` param |
| `src/app/pages/movies/series/anime/cartoons/news/` | Modified | Retype PanelState, use `ContentPageService` |
| `src/app/pages/home/open-trailer/` | Modified | Retype `any` references |
| `src/app/pages/login/create-account/forgot-password/edit-profile/` | Modified | Type catch-clause errors |
| `src/app/components/movies-panel/` | Modified | Type input, ViewChild, ResizeObserver |
| `src/app/components/movies-card/` | Modified | Type input + methods |
| `src/app/components/filter-bar/` | Modified | Type suggestions, ViewChild/ViewChildren, debounce timer type |
| `src/app/components/filter-bar/filter-bar.html` | Modified | Fix `$any` cast, add ARIA |
| `src/app/pages/settings/settings.html` | Modified | Fix `$any` cast |
| 5 CSS files | Modified | Consolidate `fadeUp` → `styles.css` |

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| Retyping breaks runtime due to wrong TMDB field assumptions | Low | Types derived from actual API consumption, not speculation |
| ViewChild → SSR hydration mismatch | Low | All replacements guarded by `afterNextRender` (existing pattern) |
| ResizeObserver replacing setTimeout changes autoload behavior | Medium | Keep timeout as fallback; verify with existing autoload tests |
| ARIA additions break e2e selectors | Low | Use `data-testid` for tests, not ARIA attributes |

## Rollback Plan

Stacked PRs = per-PR revert. Revert PR A → PR B and C break (they depend on types). Revert PR B only → PR C may still compile (ARIA is additive). Worst case: `git revert {merge-commit}` for each PR in reverse order (C → B → A).

## Dependencies

- PR A must land before PR B starts
- PR B must land before PR C starts
- No external dependency

## Success Criteria

- [ ] Zero `any` annotations in `src/app/` TypeScript files
- [ ] Zero `$any` casts in HTML templates
- [ ] Zero `querySelector` calls in components (only in guards with `afterNextRender`)
- [ ] Zero duplicate `@keyframes fadeUp` definitions
- [ ] `npx tsc --noEmit` passes with strict mode
- [ ] Search `<input>` has `aria-label`
- [ ] All dropdown toggles have `aria-expanded` binding
