import type { TmdbMovieSearch } from "../../../types/tmdb/Movies"
import type { TmdbSeriesSearch } from "../../../types/tmdb/Series"
import type { User } from "../../auth/contexts/UserContext"
import authFetch from "../../auth/utils/authFetch"

type ReturnValue = {
    data: TmdbMovieSearch[] | TmdbSeriesSearch[];
    canFetch: boolean;
} | { error: Error }

export default async function handleFetchMedia(
    searchQuery: string, 
    page: string, 
    type: "movies" | "series",
    setUser: React.Dispatch<React.SetStateAction<User | null>>,
    reqOpts?: RequestInit
): Promise<ReturnValue> {
    try {
        const searchParams = new URLSearchParams([
            ["query", searchQuery],
            ["page", page],
            ["type", type],
        ])

        const res = await authFetch(
            `/v1/media?${searchParams.toString()}`, 
            setUser, 
            reqOpts
        )

        if (res.ok) {
            const json = await res.json() as {data: {results: TmdbMovieSearch[] | TmdbSeriesSearch[]}}
            const canFetch = json.data.results.length == 20
            return {
                data: json.data.results,
                canFetch
            }
        }

        throw new Error("Something went wrong")
    }
    catch(e) {
        if (e instanceof Error)
            return {error: e}
        return {error: new Error("Something went wrong")}
    }
}