import type { WatchlistCommons } from "../../../types/watchlist/Watchlist"

type WatchStatus = WatchlistCommons["status"]

export default function addWatchStatusType(input: string): WatchStatus {
    switch(input) {
        case "WATCHED" satisfies WatchStatus:
        case "IN_PROGRESS" satisfies WatchStatus:
        case "PLANNED" satisfies WatchStatus:
        case "DROPPED" satisfies WatchStatus:
            return input
        default:
            throw new Error("Invalid watch status")
    }
}