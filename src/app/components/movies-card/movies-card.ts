import { Component, Input, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { FilterEngine } from '../../services/filter-engine.service';
import { PlaylistService } from '../../services/playlist.service';

/** Minimal interface for data the card needs — satisfied by both TmdbContent and PlaylistItem */
export interface MovieCardData {
  id: number;
  title?: string;
  name?: string;
  overview?: string;
  poster_path: string | null;
  backdrop_path?: string | null;
  vote_average: number;
  release_date?: string;
  first_air_date?: string;
  genre_ids?: number[];
  original_language?: string;
  media_type?: 'movie' | 'tv';
  popularity?: number;
}

@Component({
  selector: 'app-movies-card',
  imports: [],
  templateUrl: './movies-card.html',
  styleUrl: './movies-card.css',
})
export class MoviesCard {
  private engine = inject(FilterEngine);
  private router = inject(Router);
  private playlist = inject(PlaylistService);

  @Input({ required: true }) movie!: MovieCardData;

  inList = computed(() => this.playlist.has(this.movie?.id));

  /** Get display title (handles movie vs TV) */
  getTitle(): string {
    return this.movie.title ?? this.movie.name ?? '';
  }

  /** Get release year (handles movie vs TV) */
  getYear(): string {
    const date = this.movie.release_date ?? this.movie.first_air_date;
    return date?.substring(0, 4) ?? '—';
  }

  playMovie(item: MovieCardData) {
    const type = item?.media_type === 'tv' || 'first_air_date' in item ? 'tv' : 'movie';
    const id = item?.id;
    if (id) this.router.navigate(['/open-trailer', type, id]);
  }

  toggleList(item: MovieCardData) {
    this.playlist.toggle({
      id: item.id,
      media_type: item.media_type === 'tv' || 'first_air_date' in item ? 'tv' : 'movie',
      title: item.title ?? item.name ?? '',
      poster_path: item.poster_path,
      vote_average: item.vote_average,
      release_date: item.release_date,
      first_air_date: item.first_air_date,
    });
  }

  get genreNames(): string {
    const ids: number[] = this.movie.genre_ids ?? [];
    const all = [...this.engine.movieGenres(), ...this.engine.tvGenres()];
    const map = new Map(all.map((g) => [g.id, g.name]));
    return (
      ids
        .slice(0, 3)
        .map((id) => map.get(id))
        .filter(Boolean)
        .join(' · ') || '—'
    );
  }

  get langLabel(): string {
    return (this.movie.original_language ?? '').toUpperCase();
  }
}
