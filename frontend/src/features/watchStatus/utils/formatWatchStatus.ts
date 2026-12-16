import type { WatchlistCommons } from "../../../types/watchlist/Watchlist";

export default function formatWatchStatus(watchStatus: WatchlistCommons["status"]) {
    return watchStatus
        .split("_")
        .map(s => s.slice(0, 1) + s.slice(1).toLowerCase())
        .join(" ")
}