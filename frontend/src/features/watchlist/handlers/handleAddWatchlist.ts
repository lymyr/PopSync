import type { WatchlistCommons, WatchListMovie, WatchlistSeries } from "../../../types/watchlist/Watchlist";
import type { User } from "../../auth/contexts/UserContext";
import authFetch from "../../auth/utils/authFetch";

type Payload = Omit<WatchlistCommons, "dateAdded" | "dateUpdated" | "userId"> & {id: number}
type Id = {movieId: number} | {seriesId: number}
interface Error {error: string}

export default async function handleAddWatchlist(
    id: Id,
    user: User,
    setUser: React.Dispatch<React.SetStateAction<User | null>>,
    status: WatchlistCommons["status"] = "PLANNED",
    rating: WatchlistCommons["rating"] = null
): Promise<WatchListMovie | WatchlistSeries | Error> {
    try {
        const body = { 
            id: "movieId" in id ? id.movieId : id.seriesId, 
            status, 
            rating
        } satisfies Payload
        const res = await authFetch(
            `/v1/users/${user.id}/watchlist/${"movieId" in id ? "movies" : "series"}`, 
            setUser, 
            {method: "post"}, 
            JSON.stringify(body)
        )
        if (!res.ok)
            throw new Error("something went wrong")
        const json = await res.json() as {data: WatchListMovie | WatchlistSeries}
        return json.data
    }
    catch(e) {
        if (e instanceof Error)
            return { error: e.message}
        return { error: "something went wrong"}
    }
}