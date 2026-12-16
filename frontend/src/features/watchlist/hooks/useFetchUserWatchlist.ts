import { useEffect, useState } from "react";
import authFetch from "../../auth/utils/authFetch";
import type { User } from "../../auth/contexts/UserContext";
import type { MediaComparison } from "../../../types/mediaComparison/MediaComparison";
import isValidWatchStatus from "../../watchStatus/utils/isValidWatchStatus";

interface State {
    data: MediaComparison,
    error: null | string,
    loading: boolean
}

interface LastIds {
    movie: string | null;
    series: string | null;
}

interface ValidationErrors {
    validationErrors?: {
        userId?: {msg: string}
    }
}

export default function useFetchUserWatchlist(
    id: number | string, 
    setUser: React.Dispatch<React.SetStateAction<User | null>>, 
    watchStatus?: string | null,
    searchQ?: string | null,
    lastId?: LastIds
) {
    const [state, setState] = useState<State>({
        data: {
            movies: [],
            series: [],
        },
        error: null,
        loading: false
    })

    useEffect(() => {
        const controller = new AbortController();
        (async () => {
            const finalParams = new URLSearchParams()
            if (searchQ)
                finalParams.append("search", searchQ)
            if (lastId?.movie)
                finalParams.append("lastMovieId", lastId.movie)
            if (lastId?.series)
                finalParams.append("lastSeriesId", lastId.series)
            if (watchStatus && isValidWatchStatus(watchStatus.toUpperCase()))
                finalParams.append("status", watchStatus.toUpperCase())

            setState({...state, error: null, loading: true})
            try {
                const res = await authFetch(`/v1/users/${id}/watchlist?${finalParams.toString()}`, setUser, {signal: controller.signal})
                if (!res.ok) {
                    if (res.headers.get("content-type")?.includes("application/json")) {
                        const json = await res.json() as ValidationErrors
                        if (json.validationErrors?.userId !== undefined)
                            throw new Error(json.validationErrors.userId.msg)
                    }
                    throw new Error("Something went wrong")
                }
                    
                const json = await res.json() as {data: MediaComparison}
                setState({
                    data: {
                        movies: json.data.movies,
                        series: json.data.series
                    }, 
                    error: null, 
                    loading: false})
            }
            catch(e) {
                if (e instanceof Error && e.name != "AbortError")
                    setState({...state, error: e.message, loading: true})
                else if (!(e instanceof Error))
                    setState({...state, error: "Something went wrong", loading: true})
            }
        })();

        return () => controller.abort()
        
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id, searchQ, lastId?.movie, lastId?.series, watchStatus])

    return state
}