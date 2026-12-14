export interface WatchlistCommons {
    // userId: number; removed for typescript convenience
    rating: string | null;
    dateAdded: string | Date;
    dateUpdated: string | Date;
    status: "PLANNED" | "IN_PROGRESS" | "DROPPED" | "WATCHED"
}

export interface WatchListMovie extends WatchlistCommons {
    movieId: number
}

export interface WatchlistSeries extends WatchlistCommons {
    seriesId: number
}