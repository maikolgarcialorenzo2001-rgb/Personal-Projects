# Exploration: Type-Safe Refactor

> Date: 2026-05-19
> Project: Movies-App (Angular 21.2 SSR + TypeScript 5.9 strict + TailwindCSS 4 + Supabase + Bun)

---

## 1. `any` Types (38 explicit occurrences + html `$any` casts)

### Current State

The codebase has **38 explicit `: any` type annotations** across TypeScript files, plus **2 `$any()` casts** in HTML templates. These fall into 5 distinct categories:

#### Category A: TMDB API Response (dominant, ~20 occurrences)
Every method in `TmdbService` returns `Observable<any>` — the API response shape is never typed.

| File | Lines | What `any` represents |
|---|---|---|
| `src/app/services/tmdb-service.ts` | 36, 58-192 | TMDB API response objects (paginated results with `results[]`, `page`, `total_pages`, `total_results`) |
| `src/app/pages/home/home.ts` | 20, 22, 42, 77, 142, 145, 159, 166, 171, 177, 183 | `trending[]`, `heroItem`, `heroCandidates`, crew/cast items, play/item helper params |
| `src/app/pages/open-trailer/open-trailer.ts` | 19, 69, 74, 77 | Full movie/TV detail (`item`), crew member, cast member, video array |
| `src/app/components/movies-card/movies-card.ts` | 13, 23, 29 | `@Input() movie`, `playMovie()` param, `toggleList()` param |
| `src/app/components/movies-panel/movies-panel.ts` | 11 | `@Input() movies[]` — essentially `TMDB.MovieResult[]` |
| `src/app/components/filter-bar/filter-bar.ts` | 31, 96, 117 | Suggestions array, suggestion filter callback, `selectSuggestion()` param |
| `src/app/pages/anime/anime.ts` | 156 | Filter callback `(m: any) =>` when filtering search results |

**PanelState.results** (`any[]`) appears in every content page:
| File | Lines |
|---|---|
| `src/app/pages/movies/movies.ts` | 13 |
| `src/app/pages/series/series.ts` | 12 |
| `src/app/pages/anime/anime.ts` | 18 |
| `src/app/pages/cartoons/cartoons.ts` | 18 |
| `src/app/pages/news/new.ts` | 15 |

#### Category B: Error/Catch handlers (6 occurrences)
```typescript
catch (err: any)  // login.ts:64, create-account.ts:112, edit-profile.ts:72, forgot-password.ts:68,88
translateLoginError(error: any): string  // login.ts:72
```
These are catch-all error handlers. The `error` is actually typed by Supabase SDK (`AuthError`), but the catch clause widens it.

#### Category C: DOM event payloads (2 `$any` casts in HTML)
| File | Lines | What it does |
|---|---|---|
| `filter-bar.html` | 14 | `($any($event.target)).value` — reads input value from event |
| `settings.html` | 254 | `($any($event.target).value)` — reads delete confirmation input |

These are Angular template casts because `$event.target` is typed as `EventTarget | null`.

#### Category D: Generic data holders (2 occurrences)
| File | Lines | What it does |
|---|---|---|
| `src/app/services/form-service.ts` | 7, 9 | `formData: any` — generic form state holder (actually FormGroup value shape) |

#### Category E: Timer variable (1 occurrence)
| File | Lines | What it does |
|---|---|---|
| `src/app/components/filter-bar/filter-bar.ts` | 35 | `private _debounceTimer: any` — should be `ReturnType<typeof setTimeout> \| undefined` |

#### Category F: Supabase callback (1 occurrence)
| File | Lines | What it does |
|---|---|---|
| `src/app/services/supabase.service.ts` | 74 | `session: any` in `onAuthStateChange` callback — Supabase SDK actually provides typed session |

### Pain Points
- **No TMDB API models exist** — every API response is consumed as `any`, forcing defensive `??` and `.` access throughout all components
- **No MovieResult/TvResult/GenreResult/CreditResult interfaces** — the whole data flow is untyped
- **`PanelState.results: any[]` is copy-pasted 5 times** — one per page component
- **Error handling uses `any`** because TypeScript catch clauses default to `unknown` in strict mode, but `any` was chosen as the easy way out
- **`$any` casts in templates** indicate the component doesn't properly type DOM event targets

### Recommendations
1. **Create `src/app/models/tmdb.ts`** with TMDB API response types: `TmdbPaginatedResponse<T>`, `MovieResult`, `TvResult`, `Genre`, `CreditsResponse`, `VideoResult`, `FullDetailResponse`
2. **Type `TmdbService` return values** — replace all `Observable<any>` with proper generics
3. **Replace `PanelState.results: any[]`** with a typed `TmdbPaginatedResponse<T>` or a shared `PanelState<T>` interface
4. **Replace `FormService` `any`** with a proper discriminated union or generic `FormData<T>`
5. **Add `Error` typing to catch clauses** — or use `unknown` with proper narrowing
6. **Replace `$any` casts** with proper `HTMLInputElement` event typing or `as` casts in component methods

---

## 2. Existing Models

### Current State

Two model files exist, both severely incomplete:

#### `src/app/models/movie-card.ts` (9 lines)
```typescript
export interface MovieCard {
    name: string;
    duration: number;
    director: string;
    rating: number;
    sinopsis: string;
    urlTrailer: string;
    urlPoster: string;
}
```
- **Not used anywhere** in the actual app — this is a domain model that was never adopted
- The app drives entirely off TMDB API shapes, which use completely different field names
- TMDB uses: `title`/`name`, `vote_average`, `overview`, `poster_path`, `backdrop_path`, `genre_ids`, `media_type`, `release_date`, `first_air_date`, `original_language`, `id`

#### `src/app/models/user.ts` (7 lines)
```typescript
export interface User {
    name: string;
    lastName?: string;
    email: string;
    password: string;
    terms: boolean;
}
```
- Partially used — `Password` and `terms` are not stored in Supabase profiles (only `name`, `lastName`, `email`)
- The app's actual user type is `Profile` defined in `supabase.service.ts`:
  ```typescript
  export interface Profile {
    id: string;
    name: string;
    lastName: string;
    email: string;
    created_at: string;
  }
  ```
- `Profile` is the real working model, but it lives in the service file, not in models/

### Data the app actually consumes from TMDB

Based on actual usage across components:

| TMDB Field | Used In | Type |
|---|---|---|
| `id` | Every component | `number` |
| `title` / `name` | Home, OpenTrailer, MoviesCard, FilterBar | `string` |
| `overview` | Home, OpenTrailer, MoviesCard | `string` |
| `poster_path` | MoviesCard, OpenTrailer | `string \| null` |
| `backdrop_path` | Home, OpenTrailer | `string \| null` |
| `vote_average` | Home, OpenTrailer, MoviesCard | `number` |
| `release_date` / `first_air_date` | Home, OpenTrailer, MoviesCard | `string` |
| `genre_ids` | Home, MoviesCard | `number[]` |
| `original_language` | MoviesCard, Anime | `string` |
| `media_type` | Home, OpenTrailer | `'movie' \| 'tv'` |
| `genres` (full) | OpenTrailer | `{ id: number; name: string }[]` |
| `results[]` | All page components | `MovieResult[]` |
| `page` | All page components | `number` |
| `total_pages` | All page components | `number` |
| `total_results` | (not consumed) | `number` |

**Credit fields consumed:**
| Field | Used In |
|---|---|
| `crew[].job` | Home, OpenTrailer |
| `crew[].name` | Home, OpenTrailer |
| `cast[].name` | Home, OpenTrailer |
| `created_by[].name` | Home, OpenTrailer |

**Video fields consumed:**
| Field | Used In |
|---|---|
| `videos.results[].site` | OpenTrailer |
| `videos.results[].key` | OpenTrailer |
| `videos.results[].type` | OpenTrailer |

### Pain Points
- `MovieCard` model is dead code — it doesn't match any TMDB response shape
- `User` model has fields (`password`, `terms`) that are never stored server-side
- `Profile` lives in `supabase.service.ts` instead of `models/`
- No TMDB-specific models exist anywhere

### Recommendations
1. **Delete or deprecate `movie-card.ts`** — it doesn't map to real data
2. **Move `Profile` to `models/user.ts`** and remove unused fields (`password`, `terms`)
3. **Create `models/tmdb.ts`** with complete response types for all consumed TMDB endpoints
4. **Add `PlaylistItem` type** (already defined in `playlist.service.ts`) to models too

---

## 3. `querySelector` Usages (5 found)

### Current State

All 5 queries are in 2 component files:

#### `src/app/components/movies-panel/movies-panel.ts:39`
```typescript
const el = this.elRef.nativeElement.querySelector('.scroll-row') as HTMLElement | null;
```
- **What**: Selects the scrollable row container to check if content fits without scrolling
- **Why**: `tryAutoLoad()` checks if `scrollWidth <= clientWidth + 50` to trigger `loadMore` when the panel doesn't fill the viewport
- **Could `@ViewChild` work?**: Yes — a `@ViewChild('scrollRow')` template reference variable would be cleaner and type-safe. The template already has a `class="scroll-row"` div.

#### `src/app/components/filter-bar/filter-bar.ts:50, 68, 228, 293`
```typescript
// Line 50: _searchInput()
this.el.nativeElement.querySelector('.search-wrapper input') as HTMLInputElement | null;

// Line 68: _updateSuggestPos()
this.el.nativeElement.querySelector('.search-wrapper');

// Line 228: toggleDropdown()
this.el.nativeElement.querySelector(`[data-drop="${id}"]`);

// Line 293: onViewportChange()
this.el.nativeElement.querySelector(`[data-drop="${id}"]`);
```
- **What**: Finding search input, suggestion container, and dropdown trigger buttons
- **Why**: Direct DOM access for reading input values, calculating fixed positions, and repositioning on scroll/resize
- **Could `@ViewChild` work?**: Partially — the search input (`#searchField` exists in HTML line 10) already has a template ref `#searchField` but it's never used. Dropdown buttons are dynamic (multiple), so `@ViewChildren` with `QueryList` could replace `querySelector('[data-drop="..."]')`.

### Pain Points
- `querySelector` is fragile — class or attribute renames in HTML break silently
- No type safety — all results require `as HTMLElement` casting
- SSR risk — `ElementRef.nativeElement` is only available after hydration, but current code guards with `typeof window` checks via `afterNextRender`

### Recommendations
1. **Add `#scrollRow` template ref** in `movies-panel.html` and use `@ViewChild('scrollRow')` — removes `querySelector` entirely from movies-panel
2. **Use existing `#searchField` ref** in filter-bar — it's already in the template (line 10) but never referenced in the component
3. **Use `@ViewChildren` with `data-drop` attribute** for dropdown buttons
4. **Fallback to `document.getElementById`** for position calculations if ViewChildren isn't practical — still better than class-based selectors

---

## 4. `setTimeout` Usages (10 found)

### Current State

| # | File | Line | Delay | Purpose | Classification |
|---|---|---|---|---|---|
| 1 | `movies-panel.ts` | 21 | 100ms | Wait for DOM update after `ngOnChanges`, then try auto-load | **Timing hack** — waiting for Angular render cycle |
| 2 | `movies-panel.ts` | 22 | 500ms | Same as above, second attempt as fallback | **Timing hack** — dual timeout pattern indicates instability |
| 3 | `filter-bar.ts` | 92 | 300ms | Debounce for search suggestions | **Genuine debounce** — correct use |
| 4 | `login.ts` | 47 | 3000ms | Show "still connecting" message if auth takes too long | **Genuine timer** — acceptable UX pattern |
| 5 | `login.ts` | (in `_clearSlowTimer`) | — | Clear the slow timer on completion | Cleanup (not a setTimeout call) |
| 6 | `create-account.ts` | 84 | 3000ms | Show "still connecting" during signup | **Genuine timer** — same pattern as login |
| 7 | `create-account.ts` | 108 | 1500ms | Redirect after success message | **Genuine timer** — acceptable UX toast timing |
| 8 | `create-account.ts` | (in `_clearSlowTimer`) | — | Cleanup | Same as #5 |
| 9 | `settings.ts` | 53 | 2500ms | Auto-hide "saved" message | **Genuine timer** — acceptable UX toast timing |
| 10 | `edit-profile.ts` | 71 | 3000ms | Auto-hide success message | **Genuine timer** — acceptable UX toast timing |

### Pain Points
- **Dual setTimeout in movies-panel (100ms + 500ms)** is a code smell — it indicates the first timeout is unreliable. This should use `afterNextRender` + a `ResizeObserver` instead.
- **No centralized timer management** — 6 different files manage their own timeouts with manual `clearTimeout`/`clearInterval`
- **No `DestroyRef` cleanup** — `create-account.ts` doesn't use `ngOnDestroy` for the success redirect timer (line 108), which could fire after component destruction

### Recommendations
1. **Replace movies-panel dual timeout** with `afterNextRender` + `ResizeObserver` on the scroll-row element
2. **Use Angular `DestroyRef`** for all timer cleanup instead of manual `_slowTimer` fields
3. **Consider a `ToastService`** for auto-hiding messages to avoid repeating the setTimeout pattern in 3 different pages

---

## 5. Repeated Patterns (loadPanel duplication)

### Current State

The `PanelState` interface + `loadPanel()` private method + `loadAllPanels()` + `loadMorePanel()` + individual page loaders are **copy-pasted across 5 page components**:

#### Files with the full pattern:
| File | Panels | Lines | Unique behavior |
|---|---|---|---|
| `src/app/pages/movies/movies.ts` | popular, action, comedy, topRated, search | 208 | Has search mode (query params from route), 4 panels |
| `src/app/pages/series/series.ts` | popular, topRated, trending | 144 | No search mode, `afterNextRender` guard |
| `src/app/pages/anime/anime.ts` | popular, topRated, trending, search | 204 | Has search mode + `ANIME_EXTRA_PARAMS` filter, filters results by `original_language === 'ja'` |
| `src/app/pages/cartoons/cartoons.ts` | popular, action, comedy, topRated, search | 215 | Has search mode + `CARTOONS_EXTRA_PARAMS` filter, same structure as movies |
| `src/app/pages/news/new.ts` | popular, topRated, trending | 148 | No search mode, same structure as series |

#### What's duplicated verbatim (5 times each):
- `PanelState` interface (`results: any[]`, `page`, `totalPages`, `loadingMore`)
- `loadAllPanels()` — creates panel config array, iterates, calls individual loaders, tracks completion
- `loadMorePanel()` — guard + increment pattern
- `loadPanel()` — subscribes to observable, destructures `data.page`, `data.total_pages`, `data.results`
- `resetAllPanels()` — loops and resets state objects
- `onFilterChange()` — most have identical implementations
- `ngOnDestroy()` — identical pattern in all 5
- Error handlers — identical except for translation key

#### Other repeated patterns across pages:
- **`isLoading` / `isRefreshing` / `error` signal triplet** — same 3 signals in every content page
- **`cancel$` / `destroy$` Subject pair** — same teardown pattern in 5 pages
- **`langChange$` subscription** — identical handler in all pages that cancels inflight requests and reloads

### Pain Points
- **~400 lines of duplicated boilerplate** across 5 files
- **Any change to loading/error handling must be repeated 5 times**
- **`afterNextRender` vs constructor timing inconsistency** — `movies.ts`/`anime.ts`/`cartoons.ts` load in constructor, `series.ts`/`news.ts` use `afterNextRender`
- **Router query param handling** is duplicated in movies, anime, cartoons but absent in series, news

### Recommendations
1. **Create `src/app/services/content-page.service.ts`** or a base class/mixin that encapsulates:
   - `PanelState<T>` generic interface
   - `loadAllPanels()`, `loadPanel()`, `loadMorePanel()`, `resetAllPanels()`
   - Loading/error state signals
   - `cancel$`/`destroy$` teardown
   - `langChange$` handler
2. **Alternatively, create a generic `ContentPage` component** with `@Input()` for panel configs that each page customizes
3. **Extract search mode** (query param handling) into a reusable mechanism
4. **Unify `afterNextRender` usage** — be consistent across all pages

---

## 6. Current Folder Structure

### Current State

```
src/app/
├── app.config.server.ts
├── app.config.ts
├── app.css
├── app.html
├── app.routes.server.ts
├── app.routes.ts
├── app.spec.ts
├── app.ts
├── components/          ← UI components (10 subdirs)
│   ├── desktop-nav/
│   ├── desktop-user-menu/
│   ├── filter-bar/
│   ├── header/
│   ├── loading-bar/
│   ├── logo/
│   ├── movies-card/
│   ├── movies-panel/
│   ├── premium-notification/
│   └── search-menu/
├── interceptors/
│   └── loading-interceptor.ts
├── models/              ← Only 2 models, barely used
│   ├── movie-card.ts
│   └── user.ts
├── pages/               ← Page components (15 subdirs)
│   ├── anime/
│   ├── cartoons/
│   ├── create-account/
│   ├── edit-profile/
│   ├── forgot-password/
│   ├── home/
│   ├── login/
│   ├── movies/
│   ├── my-playlist/
│   ├── news/
│   ├── open-trailer/
│   ├── series/
│   ├── settings/
│   ├── terms/
│   └── welcome/
└── services/            ← Global services (17 files)
    ├── auth.guard.ts
    ├── filter-engine.service.ts
    ├── form-service.ts
    ├── loading.service.ts
    ├── login-service.ts
    ├── playlist.service.ts
    ├── supabase.service.ts
    ├── terms-service.ts
    ├── tmdb-service.ts
    ├── translate.service.ts
    ├── user-list.ts
    └── user-settings.service.ts
    + 5 spec files
```

### Current Organization Pattern
- **Layer-based**: `components/`, `pages/`, `services/`, `models/`, `interceptors/`
- Components follow atomic-ish design but are flat under `components/` rather than nested by domain
- Pages are flat — 15 page directories, each with `.ts`, `.html`, `.css`, optionally `.spec.ts`
- Services are flat — 17 service files in one directory, mixing concerns (auth, TMDB, translation, settings, playlist, loading, etc.)

### How Feature/Domain-Based Organization Would Look

```
src/app/
├── core/                    ← Singleton services, guards, interceptors
│   ├── services/
│   │   ├── supabase.service.ts
│   │   ├── loading.service.ts
│   │   └── translate.service.ts
│   ├── guards/
│   │   └── auth.guard.ts
│   └── interceptors/
│       └── loading-interceptor.ts
├── shared/                  ← Reusable components, models, pipes
│   ├── components/
│   │   ├── header/
│   │   ├── loading-bar/
│   │   ├── logo/
│   │   ├── movies-card/
│   │   ├── movies-panel/
│   │   └── filter-bar/
│   ├── models/
│   │   ├── tmdb.ts
│   │   ├── user.ts
│   │   └── playlist.ts
│   └── services/
│       ├── filter-engine.service.ts
│       ├── playlist.service.ts
│       ├── user-settings.service.ts
│       └── form-service.ts
├── features/                ← Feature modules (domain-based)
│   ├── auth/
│   │   ├── login/
│   │   ├── create-account/
│   │   ├── forgot-password/
│   │   └── login-service.ts
│   ├── browse/              ← All content browsing pages
│   │   ├── home/
│   │   ├── movies/
│   │   ├── series/
│   │   ├── anime/
│   │   ├── cartoons/
│   │   └── news/
│   ├── player/
│   │   └── open-trailer/
│   ├── profile/
│   │   ├── edit-profile/
│   │   ├── settings/
│   │   └── my-playlist/
│   └── info/
│       ├── terms/
│       └── welcome/
└── app.ts, app.routes.ts, etc.
```

### Pain Points
- **Flat services directory** mixes global infra (Supabase) with domain logic (filter-engine, playlist)
- **`login-service.ts` in services/** but `login/` page in pages/ — auth service should be closer to auth feature
- **`form-service.ts`** is a generic data-passing service used only between `terms/` and `create-account/` — should live closer to the auth feature
- **`models/` has only 2 files** and neither is actually used by the app's data flow
- **No barrel exports** — every import uses long relative paths like `../../services/filter-engine.service`

### Recommendations
1. **Restructure to `core/`, `shared/`, `features/`** — don't do this in the same PR as the type-safe refactor, but plan for it
2. **Move domain services into feature directories** (e.g., `auth/login-service.ts`, `browse/filter-engine.service.ts`)
3. **Create barrel exports** for `core/` and `shared/`
4. **Populate `shared/models/`** with real TMDB types

---

## 7. Accessibility

### Current State

#### What exists:
- **`aria-label` on search clear buttons** (filter-bar.html:21, 94) — correct
- **`aria-label` on play button** (movies-card.html:71) — correct
- **`aria-label` on add/remove list buttons** (movies-card.html:80, open-trailer.html:53) — correct
- **`aria-checked` on toggle switches** (settings.html:89, 111) — correct
- **`[attr.aria-label]` binding** on dynamic labels — correct pattern (translates labels)
- **Semantic `<nav>`** in desktop-nav.html:1 — correct
- **Semantic `<header>`** in header.html:1 — correct
- **Semantic `<h1>` through `<h3>`** in home.html, movies-card.html, open-trailer.html — correct
- **`prefers-reduced-motion` media query** in home.css:76-79 — excellent
- **`focus-visible` styles** on cards (movies-card.html:5) — good

#### What's missing:

**Critical (navigation & forms):**
- Search input (`filter-bar.html:10-17`) has no `aria-label` or `aria-describedby` — screen readers see a bare text input
- Filter dropdowns (`data-drop="genre|sort|year"`) have no `aria-expanded`, `aria-haspopup`, `role="combobox"`, or `aria-controls`
- Dropdown menus have no `role="menu"` or `role="listbox"`
- Suggestion list (`filter-bar.html:122-147`) has no `role="listbox"`, `aria-activedescendant`, or `aria-selected` on items
- Desktop user menu dropdown has no `role="menu"` or keyboard navigation for menu items
- `HostListener('document:click')` for closing dropdowns provides no Escape key fallback when a dropdown is focused
- No `aria-live` region for dynamic content updates (search results loading, error messages)
- Back button in open-trailer.html is a `<button>` but has no `aria-label`

**Moderate:**
- Loading spinners have no `role="status"` or `aria-label`
- Genre/sort/year dropdown buttons have no `aria-label` identifying what they control
- Close button (`✕`) in home.html:60 uses an HTML entity — no `aria-label`
- Hero section has no `aria-label` on the "Play" button
- The info expandable section has no `aria-expanded` on the toggle button

**Keyboard navigation issues:**
- Filter dropdowns can't be navigated with arrow keys when open (only the suggestion dropdown supports keyboard)
- No focus trap in modals (premium notification, delete account confirmation)
- No visible focus indicators on several interactive elements (filter-bar dropdown items use only color changes)

**Semantic HTML gaps:**
- `movies-panel.html` uses `<h2>` which is good, but `movies-card.html` uses `<h3>` inside the card — correct hierarchy
- Some buttons use `class="cursor-pointer"` instead of relying on `<button>`'s native pointer — these are fine since they are `<button>` elements
- The main content area (`<section class="content-area">`) is good, but no `role="main"` or `<main>` landmark

### Recommendations
1. **Add `aria-label` to search input** — the most critical fix
2. **Add ARIA roles to dropdowns** — `combobox`/`listbox`/`option` for suggestions, `menu`/`menuitem` for user menu
3. **Add `aria-expanded` bindings** to all dropdown toggles
4. **Add `aria-live="polite"`** to error messages and loading indicators
5. **Add `role="status"`** to all loading spinners
6. **Implement focus management** — trap focus within modals, return focus to toggle after dropdown close
7. **Add keyboard navigation** — Escape for all dropdowns, arrow keys for dropdown option lists
8. **Add `aria-describedby`** to form validation error messages

---

## 8. Design/Animation Patterns

### Current State

#### CSS Animations (global + component-level)

| Name | Type | Defined In | Used Where |
|---|---|---|---|
| `@keyframes fadeUp` | Slide + fade in | `filter-bar.css:88`, `login.css:7`, `terms.css:32`, `create-account.css:20`, `forgot-password.css:7` | Dropdowns, suggestions, modals, error messages |
| `@keyframes slideIn` | Slide in from right | `create-account.css:25` | Success notification |
| `@keyframes panelFadeIn` | Fade + translate up | `home.css:57` | Content panels on home page |
| `@keyframes heroFadeIn` | Fade + translate up | `home.css:66` | Hero content section |
| `@keyframes shimmer` | Horizontal bg sweep | `styles.css:30` | Loading bar (global) |
| `@keyframes shine` | Diagonal shine sweep | `styles.css:17` | Shine effect (defined, usage unclear) |

#### Tailwind Utility Animations Used Inline
| Class / Style | Used In | Effect |
|---|---|---|
| `animate-spin` | 10+ templates | Loading spinner |
| `animate-pulse` | login, create-account | "still connecting" text |
| `animate-shimmer` | loading-bar.html | Loading bar animation |
| `animate-[fadeUp_0.3s_ease-out]` | 8+ places | Inline keyframe reference for dropdowns/modals |
| `transition-all duration-200/300/400` | All components | Various hover/focus transitions |
| `hover:scale-105/110` | Cards, buttons | Hover scale effect |
| `hover:-translate-y-px` | Nav links | Subtle lift on hover |

#### CSS-Only Animations (no JS)
- `.hero-bg` has `transition: background-image 1s ease-in-out` for hero rotation
- `.group:hover .card-text-scroll-inner` has `transform: translateY(-50%)` with `transition: transform 10s ease-out` for auto-scrolling card text
- `.scroll-row` has `scroll-smooth` for smooth scrolling
- Custom scrollbar styling in movies-panel and filter-bar

#### Key Observations
- **`fadeUp` is duplicated 5 times** across different CSS files — identical keyframes copy-pasted
- **`animate-[fadeUp_...]` inline references** (Tailwind arbitrary value syntax) are used over the named class because Tailwind's `@keyframes` aren't in the same CSS layer — problematic pattern
- **No CSS animation library** — all animations are hand-rolled
- **`prefers-reduced-motion`** is only respected in home.css — not in any other component
- **Animation durations vary inconsistently**: 0.15s (dropdown items), 0.2s (user menu), 0.3s (modals, errors), 0.4s (hero content, success messages), 10s (card text scroll)
- **The card text scroll animation** (10s `translateY(-50%)`) is a creative but fragile CSS-only solution for long synopses

### Recommendations
1. **Consolidate `fadeUp` into a single global CSS location** (e.g., `styles.css`) — eliminate 5 duplicate keyframes
2. **Define Tailwind theme extensions** in `tailwind.config` (or CSS `@theme`) for `fadeUp`, `slideIn`, `panelFadeIn` so they can be used as `animate-fadeUp` instead of `animate-[fadeUp_...]`
3. **Add `prefers-reduced-motion` globally** — not just in home.css
4. **Standardize animation durations** — e.g., `fast: 150ms`, `normal: 300ms`, `slow: 400ms`
5. **Consider framer-motion or Angular animations** only if animation complexity grows — current hand-rolled CSS is adequate

---

## Summary of Pain Points (Priority Order)

| Priority | Pain Point | Files Affected | Effort |
|---|---|---|---|
| 🔴 P0 | No TMDB API types — entire data flow is `any` | tmdb-service.ts + 15+ consumers | High |
| 🔴 P0 | `PanelState` + `loadPanel()` duplicated 5x | movies, series, anime, cartoons, news | High |
| 🟠 P1 | Dead model (`MovieCard`) vs missing real models | models/movie-card.ts vs actual TMDB usage | Low |
| 🟠 P1 | `querySelector` instead of `@ViewChild` | movies-panel.ts, filter-bar.ts | Low |
| 🟠 P1 | Dual setTimeout hack in movies-panel | movies-panel.ts:21-22 | Low |
| 🟠 P1 | Error handlers use `any` instead of typed errors | 6 pages (login, create-account, etc.) | Low |
| 🟠 P1 | Missing ARIA on search input + dropdowns | filter-bar.html, desktop-user-menu.html | Medium |
| 🟠 P1 | Duplicate `fadeUp` keyframes (5 copies) | 5 CSS files | Low |
| 🟡 P2 | `FormService` uses `any` for cross-page state | form-service.ts | Low |
| 🟡 P2 | `$any($event.target)` casts in templates | filter-bar.html, settings.html | Low |
| 🟡 P2 | Inconsistent `afterNextRender` usage | series/news vs movies/anime/cartoons | Low |
| 🟡 P2 | No `role` attributes on dynamic content | filter-bar.html, loading-bar.html | Medium |
| 🟡 P2 | Layer-based folder structure hinders cohesion | All files | High (separate PR) |
| 🟡 P2 | `prefers-reduced-motion` only in home.css | All animated components | Low |

---

## Key Files Affected (Absolute Paths)

- `C:/Users/Maikol/Documents/CV-Projects/Movies-App/src/app/models/movie-card.ts` — dead code, delete or rewrite
- `C:/Users/Maikol/Documents/CV-Projects/Movies-App/src/app/models/user.ts` — needs Profile merge
- `C:/Users/Maikol/Documents/CV-Projects/Movies-App/src/app/services/tmdb-service.ts` — **primary target**, retype all methods
- `C:/Users/Maikol/Documents/CV-Projects/Movies-App/src/app/services/filter-engine.service.ts` — retype `discover()` return + `searchMovies()`
- `C:/Users/Maikol/Documents/CV-Projects/Movies-App/src/app/services/form-service.ts` — replace `any` with generic
- `C:/Users/Maikol/Documents/CV-Projects/Movies-App/src/app/services/supabase.service.ts` — retype `onAuthStateChange` callback
- `C:/Users/Maikol/Documents/CV-Projects/Movies-App/src/app/pages/movies/movies.ts` — extract PanelState, fix loadPanel
- `C:/Users/Maikol/Documents/CV-Projects/Movies-App/src/app/pages/series/series.ts` — same
- `C:/Users/Maikol/Documents/CV-Projects/Movies-App/src/app/pages/anime/anime.ts` — same
- `C:/Users/Maikol/Documents/CV-Projects/Movies-App/src/app/pages/cartoons/cartoons.ts` — same
- `C:/Users/Maikol/Documents/CV-Projects/Movies-App/src/app/pages/news/new.ts` — same
- `C:/Users/Maikol/Documents/CV-Projects/Movies-App/src/app/pages/home/home.ts` — retype all `any` references
- `C:/Users/Maikol/Documents/CV-Projects/Movies-App/src/app/pages/open-trailer/open-trailer.ts` — retype item, crew, cast, videos
- `C:/Users/Maikol/Documents/CV-Projects/Movies-App/src/app/pages/login/login.ts` — fix error typing
- `C:/Users/Maikol/Documents/CV-Projects/Movies-App/src/app/pages/create-account/create-account.ts` — fix error typing
- `C:/Users/Maikol/Documents/CV-Projects/Movies-App/src/app/pages/forgot-password/forgot-password.ts` — fix error typing
- `C:/Users/Maikol/Documents/CV-Projects/Movies-App/src/app/pages/edit-profile/edit-profile.ts` — fix error typing
- `C:/Users/Maikol/Documents/CV-Projects/Movies-App/src/app/components/movies-panel/movies-panel.ts` — type input, fix querySelector, fix timeout
- `C:/Users/Maikol/Documents/CV-Projects/Movies-App/src/app/components/movies-card/movies-card.ts` — type input + methods
- `C:/Users/Maikol/Documents/CV-Projects/Movies-App/src/app/components/filter-bar/filter-bar.ts` — type suggestions, fix querySelector, fix timer type
- `C:/Users/Maikol/Documents/CV-Projects/Movies-App/src/app/components/filter-bar/filter-bar.html` — fix $any cast, add ARIA
- `C:/Users/Maikol/Documents/CV-Projects/Movies-App/src/app/pages/settings/settings.html` — fix $any cast

---

## Ready for Proposal

**Yes.** The exploration reveals a clear, well-bounded scope for a type-safe refactor:

1. **Create `models/tmdb.ts`** with all TMDB response types
2. **Retype `TmdbService`** to use the new types
3. **Create shared `ContentPageState` abstraction** to eliminate 5x PanelState duplication
4. **Retype all component inputs/methods** currently using `any`
5. **Fix `querySelector` usages** with `@ViewChild`
6. **Fix `setTimeout` hack** in movies-panel
7. **Fix `$any` casts** in templates
8. **Add ARIA attributes** (minimum viable: search input label, dropdown roles/expanded)
9. **Consolidate duplicate `fadeUp` keyframes**
10. **Clean up dead model + move real models**

The proposal phase should estimate whether this is one change or split into 2-3 stacked PRs (e.g., models+service first, then components, then accessibility/cleanup).
