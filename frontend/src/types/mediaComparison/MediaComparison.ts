import type { Movie } from "../tmdb/Movies";
import type { Series } from "../tmdb/Series";

interface UserWatchlist {
    id: number;
    username: string;
    pfpPath: string;
    rating: number | null;
    hasWatched: boolean;
    dateAdded: string;
    dateUpdated: string;
}

interface MovieComparison extends Movie {
    users: UserWatchlist[]
}

interface SeriesComparison extends Series {
    users: UserWatchlist[]
}

export interface TypedMovieComparison extends MovieComparison {
    type: "movie"
}

export interface TypedSeriesComparison extends SeriesComparison {
    type: "series"
}

export interface MediaComparison {
    movies: MovieComparison[]
    series: SeriesComparison[]
}

export interface TypedMediaComparsion {
    movies: TypedMovieComparison[]
    series: TypedSeriesComparison[]
}