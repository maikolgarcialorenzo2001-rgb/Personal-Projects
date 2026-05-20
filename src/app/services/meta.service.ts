import { Injectable, inject, PLATFORM_ID, computed, effect } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { isPlatformServer } from '@angular/common';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';

export interface SeoConfig {
  title: string;
  description: string;
  image?: string;
  url?: string;
}

const DEFAULT_TITLE = 'CineVerse';
const DEFAULT_DESCRIPTION =
  'Discover movies, series, anime, and cartoons. Your personal streaming guide with curated playlists and recommendations.';
const DEFAULT_IMAGE = 'https://cineverse.app/assets/img/hero.jpg';
const BASE_URL = 'https://cineverse.app';

const ROUTE_META: Record<string, SeoConfig> = {
  '': {
    title: 'CineVerse — Home',
    description: 'Discover the best movies, series, anime, and cartoons all in one place.',
  },
  home: {
    title: 'CineVerse — Home',
    description: 'Browse trending movies and series, curated just for you.',
  },
  movies: {
    title: 'CineVerse — Movies',
    description: 'Explore popular movies, new releases, and timeless classics.',
  },
  series: {
    title: 'CineVerse — Series',
    description: 'Discover trending TV series and binge-worthy shows.',
  },
  anime: {
    title: 'CineVerse — Anime',
    description: 'Find the best anime series and movies for every taste.',
  },
  cartoons: {
    title: 'CineVerse — Cartoons',
    description: 'Animated movies and shows for all ages.',
  },
  news: {
    title: 'CineVerse — News',
    description: 'Latest entertainment news, trailers, and updates.',
  },
  'my-playlist': {
    title: 'CineVerse — My Playlist',
    description: 'Your personal collection of saved movies and series.',
  },
  settings: {
    title: 'CineVerse — Settings',
    description: 'Manage your CineVerse account preferences.',
  },
  login: {
    title: 'CineVerse — Login',
    description: 'Sign in to your CineVerse account.',
  },
};

@Injectable({
  providedIn: 'root',
})
export class MetaService {
  private meta = inject(Meta);
  private title = inject(Title);
  private router = inject(Router);
  private platformId = inject(PLATFORM_ID);

  private currentConfig = computed<SeoConfig>(() => {
    const url = this.router.url.split('?')[0].split('#')[0];
    const path = url.replace(/^\//, '').replace(/\/$/, '') || '';
    const segments = path.split('/');
    const key = segments[0] || '';

    return ROUTE_META[key] ?? {
      title: `${DEFAULT_TITLE} — ${key ? key.charAt(0).toUpperCase() + key.slice(1) : 'Home'}`,
      description: DEFAULT_DESCRIPTION,
    };
  });

  constructor() {
    // Set initial meta on construction (handles SSR initial render)
    this.setMeta(this.currentConfig());

    // Update meta on navigation
    if (!isPlatformServer(this.platformId)) {
      this.router.events
        .pipe(filter((event) => event instanceof NavigationEnd))
        .subscribe(() => {
          this.setMeta(this.currentConfig());
        });
    }
  }

  /** Set all SEO meta tags for the current route */
  setMeta(config: SeoConfig): void {
    const fullTitle = config.title;
    const description = config.description;
    const image = config.image ?? DEFAULT_IMAGE;
    const url = config.url ?? `${BASE_URL}${this.router.url}`;

    // Document title
    this.title.setTitle(fullTitle);

    // Basic meta
    this.meta.updateTag({ name: 'description', content: description });

    // Open Graph
    this.meta.updateTag({ property: 'og:title', content: fullTitle });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.updateTag({ property: 'og:image', content: image });
    this.meta.updateTag({ property: 'og:url', content: url });
    this.meta.updateTag({ property: 'og:type', content: 'website' });
    this.meta.updateTag({ property: 'og:site_name', content: DEFAULT_TITLE });

    // Twitter Card
    this.meta.updateTag({ name: 'twitter:card', content: 'summary_large_image' });
    this.meta.updateTag({ name: 'twitter:title', content: fullTitle });
    this.meta.updateTag({ name: 'twitter:description', content: description });
    this.meta.updateTag({ name: 'twitter:image', content: image });
  }

  /** Set meta for dynamic content (e.g., movie detail pages) */
  setDynamicMeta(config: Partial<SeoConfig>): void {
    const base = this.currentConfig();
    this.setMeta({ ...base, ...config });
  }
}
