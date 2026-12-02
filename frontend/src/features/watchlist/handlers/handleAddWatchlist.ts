import type { TypedWlMovie, TypedWlSeries, WatchlistCommons } from "../../../types/watchlist/Watchlist";
import type { User } from "../../auth/contexts/UserContext";
import authFetch from "../../auth/utils/authFetch";

interface TypedError {type: "error"; error: string}

export default async function handleAddWatchlist(
    type: "series" | "movie",
    id: number,
    user: User,
    setUser: React.Dispatch<React.SetStateAction<User | null>>,
    hasWatched: WatchlistCommons["hasWatched"] = false,
    rating: WatchlistCommons["rating"] = null
): Promise<TypedWlMovie | TypedWlSeries | TypedError> {
    try {
        const body = JSON.stringify({ id, hasWatched, rating })
        const res = await authFetch(
            `/v1/users/${user.id}/watchlist/${type == "movie" ? "movies" : type}`, 
            setUser, 
            {method: "post"}, 
            body
        )
        if (!res.ok)
            throw new Error("something went wrong")
        const returnValue = { hasWatched, rating, dateAdded: new Date(), dateUpdated: new Date() }
        if (type == "movie")
            return {...returnValue, type, movieId: id}
        return {...returnValue, type, seriesId: id}
    }
    catch(e) {
        if (e instanceof Error)
            return {type: "error", error: e.message}
        return {type: "error", error: "something went wrong"}
    }
}