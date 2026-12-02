import type { TypedWlMovie, TypedWlSeries, WatchlistCommons } from "../../../types/watchlist/Watchlist";
import type { User } from "../../auth/contexts/UserContext";
import authFetch from "../../auth/utils/authFetch";

interface TypedError {type: "error"; error: string}

interface ValErr {
    validationErrors?: {
        hasWatched?: {msg: string}
        rating?: {msg: string}
    }
}


export default async function handleUpdateWatchlist(
    type: "series" | "movie",
    id: number,
    user: User,
    setUser: React.Dispatch<React.SetStateAction<User | null>>,
    hasWatched: WatchlistCommons["hasWatched"],
    rating: WatchlistCommons["rating"]
): Promise<TypedWlMovie | TypedWlSeries | TypedError> {
    try {
        const body = JSON.stringify({ hasWatched, rating })
        const res = await authFetch(
            `/v1/users/${user.id}/watchlist/${type == "movie" ? "movies" : type}/${id}`, 
            setUser, 
            {method: "put"}, 
            body
        )
        if (!res.ok) {
            if (res.headers.get("content-type")?.includes("application/json")) {
                const json = await res.json() as ValErr
                if (!json.validationErrors)
                    throw new Error("something went wrong")
                throw new Error(json.validationErrors.rating?.msg || json.validationErrors.hasWatched?.msg || "something went wrong")
            }
            else
                throw new Error("something went wrong")
        }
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