import { Component, Input, computed } from '@angular/core';
import { Router } from '@angular/router';
import { FilterEngine } from '../../services/filter-engine.service';
import { PlaylistService } from '../../services/playlist.service';

@Component({
  selector: 'app-movies-card',
  imports: [],
  templateUrl: './movies-card.html',
  styleUrl: './movies-card.css',
})
export class MoviesCard {
  @Input({ required: true }) movie: any;

  inList = computed(() => this.playlist.has(this.movie?.id));

  constructor(
    private engine: FilterEngine,
    private router: Router,
    private playlist: PlaylistService,
  ) {}

  playMovie(item: any) {
    const type = item?.media_type === 'tv' || item?.first_air_date ? 'tv' : 'movie';
    const id = item?.id;
    if (id) this.router.navigate(['/open-trailer', type, id]);
  }

  toggleList(item: any) {
    this.playlist.toggle({
      id: item.id,
      media_type: item.media_type === 'tv' || item.first_air_date ? 'tv' : 'movie',
      title: item.title || item.name,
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
    return ids.slice(0, 3).map((id) => map.get(id)).filter(Boolean).join(' · ') || '—';
  }

  get langLabel(): string {
    return (this.movie.original_language ?? '').toUpperCase();
  }
}
