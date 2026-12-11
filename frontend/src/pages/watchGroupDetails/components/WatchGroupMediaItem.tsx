import { useState } from "react";
import type { TmdbMovieSearch } from "../../../types/tmdb/Movies";
import type { TmdbSeriesSearch } from "../../../types/tmdb/Series";
import styles from "./WatchGroupMediaItem.module.css"
import type { LoadingErrorState } from "../../../types/LoadingErrorState";
import useContextWatchGroupDetails from "../../../features/watchGroup/hooks/useContextWatchGroupDetails";
import useContextUser from "../../../features/auth/hooks/useContextUser";
import authFetch from "../../../features/auth/utils/authFetch";

interface Props {
    data: TmdbMovieSearch | TmdbSeriesSearch
}

// todo: add hasAdded and if hasAdded = true then it will prompt parent to refetch comparison media
export default function WatchGroupMediaItem({data}: Props) {
    const {watchGroup} = useContextWatchGroupDetails()
    const {setUser} = useContextUser()
    
    const [state, setState] = useState<LoadingErrorState>({
        loading: false,
        error: null
    })

    const [added, setAdded] = useState(false)

    async function handleAddToWatchGroup() {
        setState({loading: true, error: null})
        const type = "name" in data ? "series" : "movies"
        const res = await authFetch(`/v1/watchgroups/${watchGroup.id}/${type}`, setUser, {method: "post"}, JSON.stringify({id: data.id}))
        if (!res.ok) {
            if (res.headers.get("content-type")?.includes("application/json")) {
                const json = await res.json() as {code?: string}
                if (json.code == "P2002") {
                    setAdded(true)
                    setState({loading: false, error: `"${("name" in data ? data.name : data.title)}" already in Watch Group`})
                    return
                }
            }
            return setState({loading: false, error: "something went wrong"})
        }
        setAdded(true)
        setState({loading: false, error: null})
    }

    return (
        <div className={styles.container}>
            <div>
                <img
                    alt="poster"
                    className="poster"
                    // todo: add adaptive res
                    src={data.poster_path ? `https://image.tmdb.org/t/p/w500/${data.poster_path}` : undefined}
                />
            </div>
            <div className={styles.detailsContainer}>
                <div>
                    <p className={styles.title}>{"name" in data ? data.name : data.title}</p>
                    <p>{"name" in data ? data.first_air_date : data.release_date}</p>
                </div>
                <button 
                    aria-label="Add to Watch Group"
                    onClick={handleAddToWatchGroup}
                    disabled={state.loading || added}
                >
                    +
                </button>
            </div>
            {
                state.error ? <p className="error-text">{state.error}</p> :
                added && <p className="info-text">Added To Watch Group</p>
                
            }
        </div>
    )
}