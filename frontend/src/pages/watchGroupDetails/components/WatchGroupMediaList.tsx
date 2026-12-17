import { useEffect, useState } from "react"
import { useParams } from "react-router"
import authFetch from "../../../features/auth/utils/authFetch"
import useContextUser from "../../../features/auth/hooks/useContextUser"
import type { ValidationError } from "../../../types/ValidationError"
import type { LoadingErrorState } from "../../../types/LoadingErrorState"
import SectionText from "../../../components/SectionText"
import type { WatchGroupMovie, WatchGroupSeries } from "../../../types/watchGroup/WatchGroupMedia"
import styles from "./WatchGroupMediaList.module.css"

interface State extends LoadingErrorState {
    lastMovieId: null | number;
    lastSeriesId: null | number;
    exhausted: boolean;
}

interface Props {
    wgMedia: (WatchGroupMovie | WatchGroupSeries)[];
    setWgMedia: React.Dispatch<React.SetStateAction<(WatchGroupMovie | WatchGroupSeries)[]>>
}

export default function WatchGroupMediaList({wgMedia, setWgMedia}: Props) {
    const {setUser} = useContextUser()
    const params = useParams()
    const [state, setState] = useState<State>({
        loading: false,
        error: null,
        lastMovieId: null,
        lastSeriesId: null,
        exhausted: false
    })

    // todo: add load more functionality
    // todo: add search functionality
    // todo: add status filter functionality
    // todo: add edit watch group media page

    useEffect(() => {
        const controller = new AbortController();
        (async () => {
            try {
                setState({...state, loading: true, error: null});
                const res = await authFetch(`/v1/watchgroups/${params.id}/media-list`, setUser, {signal: controller.signal})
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
                setWgMedia([...wgMedia, ...json.data.watchGroupMovies, ...json.data.watchGroupSeries])
                setState({loading: false, error: null, lastMovieId, lastSeriesId, exhausted })
            }
            catch(e) {
                if (e instanceof Error && e.name != "AbortError")
                    setState({...state, loading: false, error: e.message});
                else if (!(e instanceof Error))
                    setState({...state, loading: false, error: "Something went wrong"});
            }
        })();
        
        return () => controller.abort()

    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [params.id, setUser])

    return (
        <>
            <ul className={`${styles.container} list-reset`}>
                {
                    wgMedia.length > 0 ?
                        wgMedia.map(w => 
                            <li key={"series" in w ? `series-${w.series.id}` : `movie-${w.movie.id}`}>
                                <div>
                                    <img 
                                        alt="Poster"
                                        className="poster"
                                        src={
                                            "series" in w ? 
                                                ( w.series.posterPath ?
                                                    `https://image.tmdb.org/t/p/w780/${w.series.posterPath}` :
                                                    undefined
                                                ) :
                                                ( w.movie.posterPath ?
                                                    `https://image.tmdb.org/t/p/w780/${w.movie.posterPath}` :
                                                    undefined
                                                )
                                        }
                                    />
                                </div>
                                <p>{"series" in w ? w.series.name : w.movie.title}</p>
                                <p>{"series" in w ? w.series.firstAirDate : w.movie.releaseDate}</p>
                                <p className="info-text">last updated: {w.dateUpdated}</p>
                                <p className="info-text">date added: {w.dateAdded}</p>
                            </li>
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
                    <button>Load More</button>
            }
        </>
        
    )
}