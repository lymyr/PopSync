import { useState, useContext, useEffect } from "react";
import { Link, useParams, useSearchParams } from "react-router"
import UserContext from "../../features/auth/contexts/UserContext";
import authFetch from "../../features/auth/utils/authFetch";
import removeNullType from "../../features/generic/utils/removeNullType";
import type { LoadingErrorState } from "../../types/LoadingErrorState";
import type { WatchGroupMediaMembers } from "../../types/watchGroup/WatchGroupMediaMembers";
import TmdbDetailsContext from "../../features/tmdb/contexts/TmdbDetailsContext";
import formatWatchStatus from "../../features/watchStatus/utils/formatWatchStatus";
import styles from "./WatchGroupMedia.module.css"

interface State extends LoadingErrorState {
    exhausted: boolean;
    lastUserId: null | number
}

export default function WatchGroupMedia() {
    const [media] = removeNullType(useContext(TmdbDetailsContext))
    const [data, setData] = useState<WatchGroupMediaMembers[]>([])
    const [state, setState] = useState<State>({ loading: false, error: null, exhausted: true, lastUserId: null })
    const [timeoutId, setTimeoutId] = useState<number>()
    const [searchParams, setSearchParams] = useSearchParams()
    const searchQ = searchParams.get("search")
    const [searchInput, setSearchInput] = useState(searchQ === null ? "" : searchQ)
    const {user, setUser} = removeNullType(useContext(UserContext));
    const params = useParams()
    if (params.seriesId === undefined && params.movieId === undefined)
        throw new Error("media id not found")
    
    async function fetchUserWatchlist(clear: boolean = false, controller?: AbortController) {
        try {
            setState({...state, error: null, loading: true})
            const searchParams = new URLSearchParams()
            if (!clear && state.lastUserId !== null)
                searchParams.append("lastUserId", state.lastUserId.toString())
            if (searchQ)
                searchParams.append("search", searchQ)
            const res = await authFetch(`/v1/watchgroups/${params.id}/media-list/${params.seriesId !== undefined ? "series" : "movies"}/${params.seriesId !== undefined ? params.seriesId : params.movieId}?${searchParams.toString()}`, setUser, {signal: controller?.signal})
            if (!res.ok)
                throw new Error("Something went wrong")
            const json = await res.json() as {data: WatchGroupMediaMembers[]}
            const lastUser = json.data.at(-1)
            setData(clear ? json.data : [...data, ...json.data])
            setState({
                error: null, 
                loading: false,
                exhausted: json.data.length < 20, // match with LIMIT in queryWatchGroupUserMovieWatchlist
                lastUserId: lastUser ? lastUser.id : null
            })
        }
        catch(e) {
            if ((e instanceof Error && e.name != "AbortError"))
                setState({...state ,error: e.message, loading: false})
            else if (!(e instanceof Error))
                setState({...state, error: "something went wrong", loading: false})
        }
    }

    function handleSearch(input: string, timeout=0) {
        clearTimeout(timeoutId)
        setTimeoutId(setTimeout(() => setSearchParams(searchParams => {
            if (input == "")
                searchParams.delete("search")
            else
                searchParams.set("search", input)
            return searchParams
        }), timeout))
    }

    useEffect(() => {
        const controller = new AbortController();
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setData([])
        fetchUserWatchlist(true, controller)
        return () => controller.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [params.id, setUser, params.seriesId, params.movieId, searchParams])

    // for updating table every time user updates their watchlist
    useEffect(() => {
        if (user && data.map(u => u.id).includes(user.id)) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setData(data.map(u => {
                if (media?.watchlist == null && u.id == user?.id) {
                    return {
                        ...u,
                        status: null,
                        rating: null,
                        dateAdded: null,
                        dateUpdated: null
                    }
                }
                else if (u.id === media?.watchlist?.userId) {
                    return {
                        ...u,
                        status: media.watchlist.status,
                        rating: media.watchlist.rating,
                        dateAdded: media.watchlist.dateAdded as string,
                        dateUpdated: media.watchlist.dateUpdated as string
                    }
                }
                return u
            }))
        }
        // if user has not been loaded yet, manually add to data list
        else if (user && media && (searchQ == null || RegExp(`${searchQ}`, "i").test(user.username))) {
            setData([{
                id: user.id,
                username: user.username,
                pfpPath: user.pfpPath,
                status: media.watchlist?.status ? media.watchlist.status : null,
                rating: typeof media.watchlist?.rating == "string" ? media.watchlist.rating : null,
                dateUpdated: media.watchlist?.dateUpdated ? media.watchlist.dateUpdated as string : null,
                dateAdded: media.watchlist?.dateAdded ? media.watchlist.dateAdded as string : null
            }, ...data])
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [media?.watchlist])

    return (
        <section className={styles.container}>
            <h3>Watch Group Members</h3>
            <div>
                <form 
                    onSubmit={(e) => {
                        e.preventDefault()
                        handleSearch(searchInput)
                    }}
                    className={styles.formContainer}
                >
                    <label htmlFor="search-wg-user">Search</label>
                    <input 
                        id="search-wg-user"
                        onChange={(e) => {
                            setSearchInput(e.target.value)
                            handleSearch(e.target.value, 450)
                        }}
                        value={searchInput}
                    />
                </form>
                {state.error && <p className="error-text">{state.error}</p>}
                <div className={styles.tableContainer}>
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th className={styles.profileHeader}>User</th>
                                <th>Status</th>
                                <th>Rating</th>
                                <th>Date Added</th>
                                <th>Date Updated</th>
                            </tr>
                        </thead>
                        <tbody>
                        { !state.loading && data.length == 0 ?
                            <tr><td colSpan={5}>No Results Found</td></tr> :
                            data.map(u =>
                                <tr key={u.id}>
                                    <th scope="row" className={styles.profileCell}>
                                        <Link to={`/profile/${u.id}`} className="link-reset">
                                            <div>
                                                <img alt="profile" className="profile" src={u.pfpPath} />
                                            </div>
                                            <p>{u.username}</p>
                                        </Link>
                                    </th>
                                    <td className={styles.statusCell}>{u.status ? formatWatchStatus(u.status) : "Not Added"}</td>
                                    <td className={styles.ratingCell}>{u.rating}</td>
                                    <td className={styles.dateCell}>{u.dateAdded}</td>
                                    <td className={styles.dateCell}>{u.dateUpdated}</td>
                                </tr>
                            )
                        }
                        { state.loading ?
                            <tr><td colSpan={5}><p className="info-text">Loading...</p></td></tr> :
                          !state.exhausted &&
                            <tr><td colSpan={5}><button onClick={() => fetchUserWatchlist()}>Load More</button></td></tr>
                        }
                        </tbody>
                    </table>
                </div>
            </div>
        </section>
        
    )
}