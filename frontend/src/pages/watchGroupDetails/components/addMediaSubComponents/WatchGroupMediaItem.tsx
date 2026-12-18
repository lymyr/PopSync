import { useContext, useState } from "react";
import type { TmdbMovieSearch } from "../../../../types/tmdb/Movies";
import type { TmdbSeriesSearch } from "../../../../types/tmdb/Series";
import styles from "./WatchGroupMediaItem.module.css"
import useContextUser from "../../../../features/auth/hooks/useContextUser";
import authFetch from "../../../../features/auth/utils/authFetch";
import { useParams } from "react-router";
import type { WatchGroupMovie, WatchGroupSeries } from "../../../../types/watchGroup/WatchGroupMedia";
import WatchGroupMediaListContext from "../../../../features/watchGroup/contexts/WatchGroupMediaListContext";
import removeNullType from "../../../../features/generic/utils/removeNullType";

interface Props {
    data: TmdbMovieSearch | TmdbSeriesSearch
    setLoading: React.Dispatch<React.SetStateAction<boolean>>
    loading: boolean
}

export default function WatchGroupMediaItem({data, loading, setLoading}: Props) {
    const mediaListContext = removeNullType(useContext(WatchGroupMediaListContext))
    const [wgMedia, setWgMedia] = mediaListContext
    const {setUser} = useContextUser()
    const params = useParams()
    if (params.id === undefined)
        throw new Error("params.id is undefined")
    
    const [error, setError] = useState<null | string>(null)
    const [added, setAdded] = useState(false)

    async function handleAddToWatchGroup() {
        setError(null)
        setLoading(true)
        const type = "name" in data ? "series" : "movies"
        const res = await authFetch(`/v1/watchgroups/${params.id}/${type}`, setUser, {method: "post"}, JSON.stringify({id: data.id}))
        if (!res.ok) {
            if (res.headers.get("content-type")?.includes("application/json")) {
                const json = await res.json() as {code?: string}
                if (json.code == "P2002") {
                    setAdded(true)
                    setError(`"${("name" in data ? data.name : data.title)}" already in Watch Group`)
                }
            }
            else 
                setError("Something went wrong")
        }
        else {
            const json = await res.json() as {data: WatchGroupMovie | WatchGroupSeries}
            setAdded(true)
            setWgMedia([json.data, ...wgMedia])
        }
        setLoading(false)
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
                    disabled={loading || added}
                >
                    +
                </button>
            </div>
            {
                error ? <p className="error-text">{error}</p> :
                added && <p className="info-text">Added To Watch Group</p>
                
            }
        </div>
    )
}