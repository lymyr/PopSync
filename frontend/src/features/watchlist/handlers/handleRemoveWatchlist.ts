import type { WatchListMovie, WatchlistSeries } from "../../../types/watchlist/Watchlist";
import type { User } from "../../auth/contexts/UserContext";
import authFetch from "../../auth/utils/authFetch";

type Id = Pick<WatchListMovie, "movieId"> | Pick<WatchlistSeries, "seriesId">

export default async function handleRemoveWatchlist(
    id: Id,
    user: User,
    setUser: React.Dispatch<React.SetStateAction<User | null>>
): Promise<undefined | string> {
    try {
        const res = await authFetch(
            `/v1/users/${user.id}/watchlist/${"movieId" in id ? "movies" : "series"}/${"movieId" in id ? id.movieId : id.seriesId}`, 
            setUser, 
            {method: "delete"}
        )
        if (!res.ok)
            throw new Error("something went wrong")
    }
    catch(e) {
        if (e instanceof Error)
            return e.message
        return "something went wrong"
    }
}