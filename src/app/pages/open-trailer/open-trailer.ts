import { Component, signal, computed, OnInit, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { Location } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { TmdbService } from '../../services/tmdb-service';
import { TranslateService } from '../../services/translate.service';
import { PlaylistService } from '../../services/playlist.service';
import { Header } from '../../components/header/header';

@Component({
  selector: 'app-open-trailer',
  imports: [Header],
  templateUrl: './open-trailer.html',
  styleUrl: './open-trailer.css',
})
export class OpenTrailer implements OnInit {
  loading = signal(true);
  item: any = null;
  trailerUrl: SafeResourceUrl | null = null;
  director = '';
  cast: string[] = [];

  inList = computed(() => this.playlist.has(this.item?.id));

  constructor(
    private route: ActivatedRoute,
    private tmdb: TmdbService,
    private sanitizer: DomSanitizer,
    private location: Location,
    public t8: TranslateService,
    private playlist: PlaylistService,
    private destroyRef: DestroyRef,
  ) {}

  goBack() {
    this.location.back();
  }

  toggleList() {
    if (!this.item) return;
    this.playlist.toggle({
      id: this.item.id,
      media_type: this.item.media_type === 'tv' || this.item.first_air_date ? 'tv' : 'movie',
      title: this.item.title || this.item.name,
      poster_path: this.item.poster_path,
      vote_average: this.item.vote_average,
      release_date: this.item.release_date,
      first_air_date: this.item.first_air_date,
    });
  }

  ngOnInit() {
    const type = this.route.snapshot.paramMap.get('type');
    const id = this.route.snapshot.paramMap.get('id');
    if (!type || !id) return;

    const obs =
      type === 'tv'
        ? this.tmdb.getTvFull(Number(id))
        : this.tmdb.getMovieFull(Number(id));

    obs.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (data) => {
        this.item = data;

        // Director
        this.director =
          data.credits?.crew?.find((c: any) => c.job === 'Director')?.name
          ?? data.created_by?.[0]?.name
          ?? '';

        // Cast (top 5)
        this.cast = (data.credits?.cast ?? []).slice(0, 5).map((c: any) => c.name);

        // Trailer video
        const videos: any[] = data.videos?.results ?? [];
        const trailer = videos.find(
          (v) => v.site === 'YouTube' && v.type === 'Trailer',
        ) ?? videos.find((v) => v.site === 'YouTube');
        if (trailer) {
          const url = `https://www.youtube.com/embed/${trailer.key}?autoplay=1&rel=0`;
          this.trailerUrl = this.sanitizer.bypassSecurityTrustResourceUrl(url);
        }

        this.loading.set(false);
      },
      error: () => (this.loading.set(false)),
    });
  }

  /** Año de estreno */
  get releaseYear(): string {
    const date = this.item?.release_date || this.item?.first_air_date;
    return date ? date.slice(0, 4) : '';
  }

  /** Runtime formateado */
  get runtime(): string {
    if (this.item?.episode_run_time?.[0]) return `${this.item.episode_run_time[0]} min`;
    if (this.item?.runtime) return `${this.item.runtime} min`;
    return '';
  }

  /** Rating */
  get rating(): string {
    return this.item?.vote_average?.toFixed(1) ?? '—';
  }

  /** Type label */
  get mediaType(): string {
    return this.item?.media_type === 'tv' || !!this.item?.first_air_date
      ? (this.t8.lang() === 'es' ? 'Serie' : 'Series')
      : (this.t8.lang() === 'es' ? 'Película' : 'Movie');
  }

  /** Backdrop URL */
  backdropUrl(path: string): string {
    return `https://image.tmdb.org/t/p/original${path}`;
  }

  /** Poster URL */
  posterUrl(path: string): string {
    return `https://image.tmdb.org/t/p/w342${path}`;
  }
}
