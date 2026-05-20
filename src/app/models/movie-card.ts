/**
 * @deprecated This interface is dead code. Use `TmdbMovieResult` or `TmdbContent`
 * from `models/tmdb.ts` instead. All TMDB data now flows through typed models.
 */
export interface MovieCard {
    name: string,
    duration: number,
    director: string,
    rating: number,
    sinopsis: string,
    urlTrailer: string,
    urlPoster: string
}
