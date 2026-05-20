import {
  Component,
  Input,
  Output,
  EventEmitter,
  signal,
  HostListener,
  ElementRef,
  afterNextRender,
  ViewChild,
  ViewChildren,
  QueryList,
  inject,
} from '@angular/core';
import { NgClass } from '@angular/common';
import { FilterEngine, ContentType, SortBy, Genre } from '../../services/filter-engine.service';
import { TranslateService } from '../../services/translate.service';
import { TmdbService } from '../../services/tmdb-service';
import type { TmdbContent } from '../../models/tmdb';

type DropdownId = 'genre' | 'sort' | 'year' | null;

export interface DropdownPos {
  top: number;
  left: number;
  width: number;
  height: number;
}

@Component({
  selector: 'app-filter-bar',
  imports: [NgClass],
  templateUrl: './filter-bar.html',
  styleUrl: './filter-bar.css',
})
export class FilterBar {
  engine = inject(FilterEngine);
  t8 = inject(TranslateService);
  private el = inject(ElementRef);
  private tmdb = inject(TmdbService);

  @Input({ required: true }) type!: ContentType;
  @Output() filterChange = new EventEmitter<void>();

  @ViewChild('searchField') private searchFieldRef!: ElementRef<HTMLInputElement>;
  @ViewChild('searchWrapper') private searchWrapperRef!: ElementRef<HTMLElement>;
  @ViewChildren('dropTarget') private dropTargets!: QueryList<ElementRef<HTMLElement>>;

  openDropdown = signal<DropdownId>(null);
  dropPos = signal<DropdownPos | null>(null);

  /** Solo se actualiza en acciones significativas (buscar, limpiar, seleccionar sugerencia) */
  searchText = signal('');
  suggestions = signal<TmdbContent[]>([]);
  showSuggestions = signal(false);
  selectedIndex = signal(-1);
  suggestPos = signal<{ top: number; left: number; width: number } | null>(null);
  private _debounceTimer!: ReturnType<typeof setTimeout>;

  constructor() {
    afterNextRender(() => {
      this._syncSearchText();
    });
  }

  /** Helper: busca el input de búsqueda en el DOM */
  private _searchInput(): HTMLInputElement | null {
    return this.searchFieldRef?.nativeElement ?? null;
  }

  /** Lee el valor actual del input desde el DOM (sin trigger de señal) */
  private _inputValue(): string {
    return this._searchInput()?.value ?? '';
  }

  /** Sincroniza searchText desde engine.query (para URL params) */
  private _syncSearchText() {
    const q = this.engine.query() ?? '';
    const inp = this._searchInput();
    if (inp) inp.value = q;
    this.searchText.set(q);
  }

  /** Calcula posición fixed para el dropdown de sugerencias */
  private _updateSuggestPos() {
    const el: HTMLElement | null = this.searchWrapperRef?.nativeElement ?? null;
    if (!el) return;
    const r = el.getBoundingClientRect();
    this.suggestPos.set({
      top: r.bottom + 6,
      left: r.left,
      width: Math.max(r.width, 320),
    });
  }

  /** Typed event handler for search input — eliminates $any cast in template */
  onSearchInputEvent(event: Event) {
    const value = (event.target as HTMLInputElement).value;
    this.onSearchInput(value);
  }

  /** Se llama en cada input — debounce para sugerencias */
  onSearchInput(_value: string) {
    this.searchText.set(_value); // solo para el botón X, no gatilla API
    this.selectedIndex.set(-1);
    clearTimeout(this._debounceTimer);

    const q = _value.trim();
    if (q.length < 2) {
      this.suggestions.set([]);
      this.showSuggestions.set(false);
      this.suggestPos.set(null);
      return;
    }

    this._debounceTimer = setTimeout(() => {
      this.tmdb.multiSearch(q).subscribe({
        next: (data) => {
          const filtered = (data.results ?? [])
            .filter((r): r is TmdbContent => r.media_type === 'movie' || r.media_type === 'tv')
            .slice(0, 6);
          this.suggestions.set(filtered);
          this.showSuggestions.set(filtered.length > 0);
          // Posición después de que Angular renderiza las sugerencias
          requestAnimationFrame(() => this._updateSuggestPos());
        },
        error: () => {
          this.suggestions.set([]);
          this.showSuggestions.set(false);
        },
      });
    }, 300);
  }

  /** Al hacer clic en el search, cierra filtros abiertos */
  onSearchClick() {
    if (this.openDropdown()) this.closeDropdown();
  }

  /** Selecciona una sugerencia y ejecuta la búsqueda */
  selectSuggestion(item: TmdbContent) {
    const title = this.getContentTitle(item);
    const inp = this._searchInput();
    if (inp) inp.value = title;
    this.searchText.set(title);
    this._closeSuggestions();
    this.engine.query.set(title);
    this.filterChange.emit();
  }

  /** Get display title from TmdbContent (handles movie vs TV union) */
  getContentTitle(item: TmdbContent): string {
    return 'title' in item ? item.title : item.name;
  }

  /** Get release year from TmdbContent (handles movie vs TV union) */
  getContentYear(item: TmdbContent): string {
    const date = 'release_date' in item ? item.release_date : item.first_air_date;
    return date?.substring(0, 4) ?? '—';
  }

  /** Get media type label */
  getContentMediaLabel(item: TmdbContent): string {
    return item.media_type === 'movie' ? 'Película' : 'Serie';
  }

  /** Cierra dropdown de sugerencias */
  private _closeSuggestions() {
    this.showSuggestions.set(false);
    this.suggestions.set([]);
    this.selectedIndex.set(-1);
    this.suggestPos.set(null);
  }

  /** Navegación por teclado en sugerencias */
  onSearchKeydown(event: KeyboardEvent) {
    const items = this.suggestions();

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      const next = this.selectedIndex() < items.length - 1 ? this.selectedIndex() + 1 : 0;
      this.selectedIndex.set(next);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      const prev = this.selectedIndex() > 0 ? this.selectedIndex() - 1 : items.length - 1;
      this.selectedIndex.set(prev);
    } else if (event.key === 'Enter') {
      if (this.selectedIndex() >= 0 && this.selectedIndex() < items.length) {
        event.preventDefault();
        this.selectSuggestion(items[this.selectedIndex()]);
      } else {
        event.preventDefault();
        this._closeSuggestions();
        this.doSearch();
      }
    } else if (event.key === 'Escape') {
      this._closeSuggestions();
    }
  }

  /** Ejecuta la búsqueda */
  doSearch() {
    const q = this._inputValue().trim();
    const inp = this._searchInput();
    if (inp) inp.value = q;
    this.searchText.set(q);
    this.engine.query.set(q || null);
    this.filterChange.emit();
    this._closeSuggestions();
  }

  /** Limpia búsqueda */
  clearSearch() {
    const inp = this._searchInput();
    if (inp) inp.value = '';
    this.searchText.set('');
    this.engine.query.set(null);
    this.filterChange.emit();
    this._closeSuggestions();
  }

  get genres(): Genre[] {
    return this.type === 'movie' ? this.engine.movieGenres() : this.engine.tvGenres();
  }

  get currentGenre(): string {
    const id = this.engine.genreId();
    if (id === null) return this.t8.t('filter.all-genres');
    return this.genres.find((g) => g.id === id)?.name ?? this.t8.t('filter.all-genres');
  }

  get currentSort(): string {
    const map: Record<SortBy, string> = {
      'popularity.desc': this.t8.t('filter.sort.popular'),
      'vote_average.desc': this.t8.t('filter.sort.rating'),
      'primary_release_date.desc': this.t8.t('filter.sort.date'),
    };
    return map[this.engine.sortBy()];
  }

  get currentYear(): string {
    const y = this.engine.year();
    return y !== null ? String(y) : this.t8.t('filter.all-years');
  }

  get sortOptions(): { value: SortBy; label: string }[] {
    return [
      { value: 'popularity.desc', label: this.t8.t('filter.sort.popular') },
      { value: 'vote_average.desc', label: this.t8.t('filter.sort.rating') },
      { value: 'primary_release_date.desc', label: this.t8.t('filter.sort.date') },
    ];
  }

  /** Check if a specific dropdown is open (for aria-expanded) */
  isOpen(id: DropdownId): boolean {
    return this.openDropdown() === id;
  }

  toggleDropdown(id: DropdownId) {
    // Cerrar sugerencias al abrir un filtro
    if (this.showSuggestions()) this._closeSuggestions();

    if (this.openDropdown() === id) {
      this.openDropdown.set(null);
      this.dropPos.set(null);
      return;
    }
    this.openDropdown.set(id);
    this.dropPos.set(null);

    // Calculate fixed position after DOM updates
    requestAnimationFrame(() => {
      const btn = this._findDropTarget(id);
      if (btn) {
        const r = btn.getBoundingClientRect();
        this.dropPos.set({
          top: r.bottom + 4,
          left: r.left,
          width: Math.max(r.width, 160),
          height: r.height,
        });
      }
    });
  }

  /** Find dropdown trigger element by ID using @ViewChildren */
  private _findDropTarget(id: DropdownId): HTMLElement | null {
    if (!this.dropTargets) return null;
    const found = this.dropTargets.find(
      (ref) => ref.nativeElement.getAttribute('data-drop') === id,
    );
    return found?.nativeElement ?? null;
  }

  closeDropdown() {
    this.openDropdown.set(null);
    this.dropPos.set(null);
  }

  selectGenre(id: number | null) {
    this.engine.genreId.set(id);
    this.closeDropdown();
    this.filterChange.emit();
  }

  selectSortBy(sort: SortBy) {
    this.engine.sortBy.set(sort);
    this.closeDropdown();
    this.filterChange.emit();
  }

  selectYear(year: number | null) {
    this.engine.year.set(year);
    this.closeDropdown();
    this.filterChange.emit();
  }

  reset() {
    this.engine.reset();
    this.closeDropdown();
    this.filterChange.emit();
  }

  @HostListener('document:click', ['$event'])
  onClickOutside(event: Event) {
    const target = event.target as HTMLElement;

    // Cierra filtros si el click es fuera del componente
    if (!this.el.nativeElement.contains(target)) {
      if (this.openDropdown()) this.closeDropdown();
    }

    // Cierra sugerencias si el click NO es en el search ni en el dropdown mismo
    if (this.showSuggestions()) {
      if (!target.closest('.search-wrapper') && !target.closest('[data-suggest]')) {
        this._closeSuggestions();
      }
    }
  }

  @HostListener('window:scroll')
  @HostListener('window:resize')
  onViewportChange() {
    // Reposition filter dropdowns on scroll/resize
    if (this.openDropdown()) {
      const id = this.openDropdown();
      const btn = this._findDropTarget(id);
      if (btn) {
        const r = btn.getBoundingClientRect();
        this.dropPos.set({
          top: r.bottom + 4,
          left: r.left,
          width: Math.max(r.width, 160),
          height: r.height,
        });
      }
    }
    // Reposition suggestions dropdown
    if (this.showSuggestions()) {
      this._updateSuggestPos();
    }
  }
}
