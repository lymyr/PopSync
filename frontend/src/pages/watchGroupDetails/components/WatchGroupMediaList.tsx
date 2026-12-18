import { useContext, useEffect, useState } from "react"
import { useParams, useSearchParams } from "react-router"
import authFetch from "../../../features/auth/utils/authFetch"
import useContextUser from "../../../features/auth/hooks/useContextUser"
import type { ValidationError } from "../../../types/ValidationError"
import type { LoadingErrorState } from "../../../types/LoadingErrorState"
import SectionText from "../../../components/SectionText"
import type { WatchGroupMovie, WatchGroupSeries } from "../../../types/watchGroup/WatchGroupMedia"
import styles from "./WatchGroupMediaList.module.css"
import type { WatchGroupDetailsType } from "../WatchGroupDetails"
import MediaListItem from "./mediaListSubComponents/MediaListItem"
import removeNullType from "../../../features/generic/utils/removeNullType"
import WatchGroupMediaListContext from "../../../features/watchGroup/contexts/WatchGroupMediaListContext"

interface State extends LoadingErrorState {
    lastMovieId: null | number;
    lastSeriesId: null | number;
    exhausted: boolean;
}

interface Props {
    wgDetails: WatchGroupDetailsType | null
}

export default function WatchGroupMediaList({wgDetails}: Props) {
    const mediaListContext = removeNullType(useContext(WatchGroupMediaListContext))
    const [wgMedia, setWgMedia] = mediaListContext
    const {setUser} = useContextUser()
    const params = useParams()
    const [searchParams] = useSearchParams()
    const [state, setState] = useState<State>({
        loading: false,
        error: null,
        lastMovieId: null,
        lastSeriesId: null,
        exhausted: false
    })

    async function handleGetMedia(clear=false, controller?: AbortController) {
        try {
            if (clear)
                setWgMedia([])
            const urlParams = new URLSearchParams([...searchParams])
            if (!clear && state.lastMovieId !== null)
                urlParams.append("lastMovieId", state.lastMovieId.toString())
            if (!clear && state.lastSeriesId !== null)
                urlParams.append("lastSeriesId", state.lastSeriesId.toString())
            setState({...state, loading: true, error: null});
            const res = await authFetch(`/v1/watchgroups/${params.id}/media-list?${urlParams.toString()}`, setUser, {signal: controller?.signal})
            if (!res.ok) {
                if (res.headers.get("content-type")?.includes("application/json")) {
                    const json = await res.json() as ValidationError
                    if (json.validationErrors?.id)
                        throw new Error(json.validationErrors.id.msg)
                }
                throw new Error("Something went wrong")
            }
            const json = await res.json() as {data: {watchGroupMovies: WatchGroupMovie[]; watchGroupSeries: WatchGroupSeries[]}}
            const lastMovieId = json.data.watchGroupMovies.at(-1)?.movie.id || null
            const lastSeriesId = json.data.watchGroupSeries.at(-1)?.series.id || null
            // match with 'takeAmount' in baseWatchGroupMediaQuery.ts
            const exhausted = json.data.watchGroupMovies.length < 20 && json.data.watchGroupSeries.length < 20
            setWgMedia(clear ? 
                [...json.data.watchGroupMovies, ...json.data.watchGroupSeries] : 
                [...wgMedia, ...json.data.watchGroupMovies, ...json.data.watchGroupSeries]
            )
            setState({loading: false, error: null, lastMovieId, lastSeriesId, exhausted })
        }
        catch(e) {
            if (e instanceof Error && e.name != "AbortError")
                setState({...state, loading: false, error: e.message});
            else if (!(e instanceof Error))
                setState({...state, loading: false, error: "Something went wrong"});
        }
    }

    useEffect(() => {
        const controller = new AbortController();
        // eslint-disable-next-line react-hooks/set-state-in-effect
        handleGetMedia(true, controller)
        return () => controller.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [params.id, setUser])

    useEffect(() => {
        const controller = new AbortController()
        // eslint-disable-next-line react-hooks/set-state-in-effect
        handleGetMedia(true, controller)
        return () => controller.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchParams])

    return (
        <>
            <ul className={`${styles.container} list-reset`}>
                {
                    wgMedia.length > 0 ?
                        wgMedia.map(w => 
                            <MediaListItem 
                                key={"series" in w ? `series-${w.series.id}` : `movie-${w.movie.id}`}
                                media={w}
                                isAdmin={wgDetails?.isAdmin}
                            />
                        ) :
                    !state.loading && !state.error && 
                        <li>Nothing added yet.</li>
                }
            </ul>
            {
                state.loading ? 
                    <SectionText text="Loading..."/> :
                state.error &&
                    <SectionText text={state.error} />
            }
            {
                !state.loading && !state.exhausted &&
                    <button onClick={() => handleGetMedia()}>Load More</button>
            }
        </>
        
    )
}