import {
  Component,
  Input,
  Output,
  EventEmitter,
  ElementRef,
  ViewChild,
  afterNextRender,
  inject,
} from '@angular/core';
import { MoviesCard, MovieCardData } from '../movies-card/movies-card';

@Component({
  selector: 'app-movies-panel',
  imports: [MoviesCard],
  templateUrl: './movies-panel.html',
  styleUrl: './movies-panel.css',
})
export class MoviesPanel {
  private elRef = inject(ElementRef);

  @Input({ required: true }) movies: MovieCardData[] = [];
  @Input() title = '';
  @Input() loadingMore = false;
  @Output() loadMore = new EventEmitter<void>();

  @ViewChild('scrollRow') private scrollRow!: ElementRef<HTMLElement>;

  constructor() {
    afterNextRender(() => {
      this.tryAutoLoad();
      this.setupResizeObserver();
    });
  }

  private setupResizeObserver() {
    if (typeof window === 'undefined') return;
    const el = this.scrollRow?.nativeElement;
    if (!el) return;

    const observer = new ResizeObserver(() => {
      this.tryAutoLoad();
    });
    observer.observe(el);
  }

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
    const el = this.scrollRow?.nativeElement;
    if (!el) return;
    // If content overflows (scrollable), no need to autoload
    if (el.scrollWidth > el.clientWidth + 50) return;
    this.loadMore.emit();
  }
}
