import { Component, Input, Output, EventEmitter, OnDestroy, OnChanges, SimpleChanges, ElementRef } from '@angular/core';
import { MoviesCard } from '../movies-card/movies-card';

@Component({
  selector: 'app-movies-panel',
  imports: [MoviesCard],
  templateUrl: './movies-panel.html',
  styleUrl: './movies-panel.css',
})
export class MoviesPanel implements OnDestroy, OnChanges {
  @Input({ required: true }) movies: any[] = [];
  @Input() title: string = '';
  @Input() loadingMore = false;
  @Output() loadMore = new EventEmitter<void>();

  constructor(private elRef: ElementRef) {}

  ngOnChanges(changes: SimpleChanges) {
    if (changes['movies'] && !changes['movies'].firstChange && this.movies.length > 0) {
      // Esperar a que el DOM se actualice, luego verificar auto-load
      setTimeout(() => this.tryAutoLoad(), 100);
      setTimeout(() => this.tryAutoLoad(), 500);
    }
  }

  ngOnDestroy() {}

  /** Scroll horizontal nativo — Angular lo vincula automáticamente post-hidratación */
  onScroll(event: Event) {
    if (this.loadingMore) return;
    const el = event.target as HTMLElement;
    if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 300) {
      this.loadMore.emit();
    }
  }

  private tryAutoLoad() {
    if (this.loadingMore) return;
    const el = this.elRef.nativeElement.querySelector('.scroll-row') as HTMLElement | null;
    if (!el || el.scrollWidth > el.clientWidth + 50) return;
    this.loadMore.emit();
  }
}
