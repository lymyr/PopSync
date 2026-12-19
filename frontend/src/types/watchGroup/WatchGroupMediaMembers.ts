import type { WatchlistCommons } from "../watchlist/Watchlist";

export type WatchGroupMediaMembers = {
    id: number;
    username: string;
    pfpPath: string;
    status: WatchlistCommons["status"] | null;
    rating: string | null;
    dateUpdated: string | null;
    dateAdded: string | null;
}