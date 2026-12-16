import type { WatchlistCommons } from "../../../types/watchlist/Watchlist";

export const watchStatuses = [
    "DROPPED", 
    "IN_PROGRESS", 
    "PLANNED", 
    "WATCHED"
] satisfies WatchlistCommons["status"][]
