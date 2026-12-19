import type { WatchListMovie, WatchlistSeries, WatchlistCommons } from "../../../types/watchlist/Watchlist";
import type { User } from "../../auth/contexts/UserContext";
import authFetch from "../../auth/utils/authFetch";

interface Error {error: string}

interface ValErr {
    validationErrors?: {
        status?: {msg:string}
        rating?: {msg: string}
    }
}

type Payload = Omit<WatchlistCommons, "dateAdded" | "dateUpdated" | "userId">
type Id = Pick<WatchlistSeries, "seriesId"> | Pick<WatchListMovie, "movieId">

export default async function handleUpdateWatchlist(
    id: Id,
    user: User,
    setUser: React.Dispatch<React.SetStateAction<User | null>>,
    body: Payload
): Promise<WatchListMovie | WatchlistSeries | Error> {
    try {
        const res = await authFetch(
            `/v1/users/${user.id}/watchlist/${"movieId" in id ? "movies" : "series"}/${"movieId" in id ? id.movieId satisfies number: id.seriesId satisfies number}`, 
            setUser, 
            {method: "put"}, 
            JSON.stringify(body)
        )
        if (!res.ok) {
            if (res.headers.get("content-type")?.includes("application/json")) {
                const json = await res.json() as ValErr
                if (!json.validationErrors)
                    throw new Error("something went wrong")
                throw new Error(json.validationErrors.rating?.msg || json.validationErrors.status?.msg || "something went wrong")
            }
            else
                throw new Error("something went wrong")
        }
        
        const json = await res.json() as {data: WatchListMovie | WatchlistSeries}
        return json.data
    }
    catch(e) {
        if (e instanceof Error)
            return { error: e.message}
        return { error: "something went wrong"}
    }
}