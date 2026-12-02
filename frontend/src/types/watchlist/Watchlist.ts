export interface WatchlistCommons {
    // userId: number; removed for typescript convenience
    hasWatched: boolean;
    rating: string | null;
    dateAdded: string | Date;
    dateUpdated: string | Date;
}

export interface WatchListMovie extends WatchlistCommons {
    movieId: number
}

export interface WatchlistSeries extends WatchlistCommons {
    seriesId: number
}

export interface TypedWlMovie extends WatchListMovie {
    type: "movie"
}

export interface TypedWlSeries extends WatchlistSeries {
    type: "series"
}