import type { Movie } from "../tmdb/Movies";
import type { Series } from "../tmdb/Series";
import type { WatchlistCommons } from "../watchlist/Watchlist";

export type WatchGroupSeries = {
    dateAdded: string;
    dateUpdated: string;
    status: WatchlistCommons["status"];
    series: Omit<Series, "seasons" | "overview">
}

export type WatchGroupMovie = {
    dateAdded: string;
    dateUpdated: string;
    status: WatchlistCommons["status"];
    movie: Omit<Movie, "overview">
}