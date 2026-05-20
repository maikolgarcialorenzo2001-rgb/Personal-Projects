# Spec: Type-Safe Refactor

## Nature of Change

This is a **pure refactor**. There are zero new or modified user-facing capabilities. The proposal's Capabilities section explicitly states "None" for both New and Modified capabilities.

No spec-level behavioral requirements change. This document exists as a formality — the real work is in the design and task breakdown.

## PR Stacks — Non-Behavioral Changes

| PR | Focus | Nature of Changes |
|----|-------|-------------------|
| **A — Foundation** | TMDB models + retype services | Add `models/tmdb.ts` with strict types, retype `TmdbService` + `FilterEngine` return types from `any` to `TMDB.*`, move `Profile` into `models/user.ts`, mark `movie-card.ts` as deprecated. No runtime changes. |
| **B — Core Refactor** | `PanelState<T>` + ViewChild + timeout fixes | Extract generic `PanelState<T>` + `ContentPageService` to eliminate 5x duplicate boilerplate, replace `querySelector`/`querySelectorAll` with `@ViewChild`/`@ViewChildren`, replace dual `setTimeout` autoload in movies-panel with `afterNextRender` + `ResizeObserver`. Component behavior preserved — only implementation internals change. |
| **C — Cleanup** | ARIA + `$any` + fadeUp + error typing + animations | Add `aria-label`/`aria-expanded` attributes, replace `$any(...)` casts in templates with proper typing, consolidate duplicate `@keyframes fadeUp` into `styles.css`, type `catch(err: unknown)` clauses, type `FormService` + `SupabaseService`, add `DestroyRef` timer cleanup. |

## Success Criteria

- [ ] Zero `any` annotations in `src/app/` TypeScript files
- [ ] Zero `$any` casts in HTML templates
- [ ] Zero `querySelector` calls in components (only in guards with `afterNextRender`)
- [ ] Zero duplicate `@keyframes fadeUp` definitions
- [ ] `npx tsc --noEmit` passes with strict mode
- [ ] Search `<input>` has `aria-label`
- [ ] All dropdown toggles have `aria-expanded` binding

## Behavioral Invariant

**Existing behavior MUST be preserved.** No functional change is acceptable. Every transformation (retyping, ViewChild migration, ResizeObserver, ARIA addition, animation consolidation) must be behavior-preserving. Verification must include:

1. `npx tsc --noEmit` compiles without errors
2. Existing unit tests pass
3. Existing e2e tests pass
4. Manual smoke test of search, filtering, autoload, and navigation flows
