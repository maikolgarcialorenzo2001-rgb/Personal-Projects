import { Component, signal, computed, OnDestroy, inject, afterNextRender } from '@angular/core';
import { Subject, forkJoin } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { Router } from '@angular/router';
import { Header } from '../../components/header/header';
import { MoviesPanel } from '../../components/movies-panel/movies-panel';
import { TmdbService } from '../../services/tmdb-service';
import { FilterEngine } from '../../services/filter-engine.service';
import { TranslateService } from '../../services/translate.service';
import type { TmdbContent } from '../../models/tmdb';

/** Check if content is a TV show */
function isTvContent(item: TmdbContent): boolean {
  return item.media_type === 'tv' || 'first_air_date' in item;
}

@Component({
  selector: 'app-home',
  imports: [Header, MoviesPanel],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home implements OnDestroy {
  private tmdb = inject(TmdbService);
  private router = inject(Router);
  engine = inject(FilterEngine);
  t8 = inject(TranslateService);

  /** Todo el contenido trending mezclado (pelis + series) */
  trending = signal<TmdbContent[]>([]);
  /** Item destacado para el hero */
  heroItem = signal<TmdbContent | null>(null);
  /** Para mostrar un loading */
  loaded = signal(false);
  /** Control del expandible de información */
  showInfo = signal(false);
  /** Info extra del hero (credits, runtime) cargada on-demand */
  heroExtra = signal<{ director: string; cast: string[]; runtime: string } | null>(null);

  /** Nombres de géneros del hero actual */
  heroGenres = computed(() => {
    const item = this.heroItem();
    if (!item?.genre_ids?.length) return [];
    const genres = isTvContent(item) ? this.engine.tvGenres() : this.engine.movieGenres();
    const map = new Map(genres.map((g) => [g.id, g.name]));
    return item.genre_ids.map((id: number) => map.get(id)).filter(Boolean);
  });

  /** Items con backdrop disponibles para rotar */
  private heroCandidates: TmdbContent[] = [];
  private heroIndex = 0;
  private rotationTimer: ReturnType<typeof setInterval> | null = null;
  private destroy$ = new Subject<void>();

  constructor() {
    afterNextRender(() => this.loadTrending());

    this.t8.langChange$.pipe(takeUntil(this.destroy$)).subscribe(() => {
      this.cancel$.next();
      this.loadTrending();
    });
  }

  ngOnDestroy() {
    this.cancel$.complete();
    this.destroy$.next();
    this.destroy$.complete();
    this.stopRotation();
  }

  private cancel$ = new Subject<void>();

  private loadTrending() {
    this.stopRotation();
    this.loaded.set(false);
    this.tmdb
      .getTrendingAll()
      .pipe(takeUntil(this.cancel$))
      .subscribe({
        next: (data) => {
          const results = data.results ?? [];
          this.trending.set(results);
          this.heroCandidates = results.filter((r) => r.backdrop_path);
          this.pickNextHero();
          this.loaded.set(true);
          this.startRotation();
        },
      });
  }

  /** Inicia rotación automática del hero */
  private startRotation() {
    this.stopRotation();
    this.rotationTimer = setInterval(() => this.pickNextHero(), 5000);
  }

  /** Detiene rotación automática */
  private stopRotation() {
    if (this.rotationTimer) {
      clearInterval(this.rotationTimer);
      this.rotationTimer = null;
    }
  }

  /** Pasa al siguiente item en la lista (cíclico) */
  private pickNextHero() {
    if (this.heroCandidates.length === 0) return;
    this.heroIndex = (this.heroIndex + 1) % this.heroCandidates.length;
    this.heroItem.set(this.heroCandidates[this.heroIndex]);
    this.showInfo.set(false);
    this.heroExtra.set(null);
  }

  /** Alternar expandible de información */
  toggleInfo() {
    const opening = !this.showInfo();
    this.showInfo.set(opening);
    if (opening) {
      this.stopRotation();
      this.fetchHeroExtra();
    } else {
      this.startRotation();
    }
  }

  /** Cerrar info */
  closeInfo() {
    this.showInfo.set(false);
    this.startRotation();
  }

  /** Obtener director, reparto, runtime del hero actual */
  private fetchHeroExtra() {
    const item = this.heroItem();
    if (!item?.id) return;
    const tv = isTvContent(item);
    const id = item.id;

    const credits$ = tv ? this.tmdb.getTvCredits(id) : this.tmdb.getMovieCredits(id);
    const details$ = tv ? this.tmdb.getTvDetails(id) : this.tmdb.getMovieDetails(id);

    forkJoin([credits$, details$])
      .pipe(takeUntil(this.cancel$))
      .subscribe({
        next: ([credits, details]) => {
          const director =
            credits.crew?.find((c) => c.job === 'Director')?.name ??
            details.created_by?.[0]?.name ??
            '';
          const cast = (credits.cast ?? []).slice(0, 3).map((c) => c.name);
          const runtime = tv
            ? details.episode_run_time?.[0]
              ? `${details.episode_run_time[0]} min`
              : ''
            : details.runtime
              ? `${details.runtime} min`
              : '';
          this.heroExtra.set({ director, cast, runtime });
        },
        error: () => {
          this.heroExtra.set({ director: '', cast: [], runtime: '' });
        },
      });
  }

  /** Get display title from TmdbContent */
  getContentTitle(item: TmdbContent): string {
    return 'title' in item ? item.title : item.name;
  }

  /** Get release year from TmdbContent */
  getContentYear(item: TmdbContent): string {
    const date = 'release_date' in item ? item.release_date : item.first_air_date;
    return date ? date.slice(0, 4) : '';
  }

  /** Reproducir: navega a la página de trailer */
  playContent(item: TmdbContent) {
    const type = isTvContent(item) ? 'tv' : 'movie';
    const id = item?.id;
    if (id) this.router.navigate(['/open-trailer', type, id]);
  }

  /** URL del backdrop del hero */
  heroBackdrop(item: TmdbContent): string {
    return `https://image.tmdb.org/t/p/original${item?.backdrop_path}`;
  }

  /** Label del tipo (Movie / Series) */
  mediaType(item: TmdbContent): string {
    return isTvContent(item) ? 'Series' : 'Movie';
  }

  /** Año de estreno */
  releaseYear(item: TmdbContent): string {
    return this.getContentYear(item);
  }

  /** Valoración formateada */
  rating(item: TmdbContent): string {
    return item?.vote_average?.toFixed(1) ?? '—';
  }
}
