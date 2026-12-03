import { useEffect, useState } from "react";
import authFetch from "../../auth/utils/authFetch";
import type { User } from "../../auth/contexts/UserContext";
import type { MediaComparison, TypedMediaComparsion } from "../../../types/mediaComparison/MediaComparison";

interface State {
    data: TypedMediaComparsion,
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
            const searchParams = searchQ ? new URLSearchParams({search: searchQ}) : null;
            const movieParams = lastId?.movie ? new URLSearchParams([
                ["lastMovieId", lastId.movie]
            ]) : null
            const seriesParams = lastId?.series ? new URLSearchParams([
                ["lastSeriesId", lastId.series]
            ]) : null

            const finalParams = 
                searchParams ? 
                    movieParams ? 
                        seriesParams ?
                            new URLSearchParams([...searchParams, ...movieParams, ...seriesParams]) :
                        new URLSearchParams([...searchParams, ...movieParams]) 
                    : searchParams 
                : movieParams ?
                    seriesParams ?
                        new URLSearchParams([ ...movieParams, ...seriesParams]) :
                    movieParams :
                null

            setState({...state, error: null, loading: true})
            try {
                const res = await authFetch(`/v1/users/${id}/watchlist${finalParams ? `?${finalParams.toString()}` : ""}`, setUser, {signal: controller.signal})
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
                        movies: json.data.movies.map(m => {return {...m, type: "movie"}}),
                        series: json.data.series.map(s => {return {...s, type: "series"}})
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
    }, [id, searchQ, lastId?.movie, lastId?.series])

    return state
}