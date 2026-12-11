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

export interface MovieComparison extends Movie {
    users: UserWatchlist[]
}

export interface SeriesComparison extends Series {
    users: UserWatchlist[]
}

export interface MediaComparison {
    movies: MovieComparison[]
    series: SeriesComparison[]
}