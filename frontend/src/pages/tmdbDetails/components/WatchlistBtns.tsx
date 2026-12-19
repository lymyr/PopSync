import { useContext, useRef, useState } from "react"
import removeNullType from "../../../features/generic/utils/removeNullType"
import handleAddWatchlist from "../../../features/watchlist/handlers/handleAddWatchlist"
import styles from "./WatchlistBtns.module.css"
import UserContext, { type User } from "../../../features/auth/contexts/UserContext"
import type { LoadingErrorState } from "../../../types/LoadingErrorState"
import EditWatchlistDialog from "../../../components/watchlist/EditWatchlistDialog"
import TmdbDetailsContext from "../../../features/tmdb/contexts/TmdbDetailsContext"
import type { WatchListMovie, WatchlistSeries } from "../../../types/watchlist/Watchlist"

export default function WatchlistBtns() {
    const [media, setMedia] = removeNullType(useContext(TmdbDetailsContext))
    if (media == null)
        throw new Error("media from tmdbDetailsContext is null")
    const {user, setUser} = removeNullType(useContext(UserContext))
    
    const [btnState, setBtnState] = useState<LoadingErrorState>({
        loading: false,
        error: null
    })

    const editWatchlistRef = useRef<HTMLDialogElement>(null)

    async function handleSubmit() {
        if (media == null)
            throw new Error("media from tmdbDetailsContext is null")
        setBtnState({loading: true, error: null})
        const res = await handleAddWatchlist(
            "title" in media ? 
                {movieId: media.id} : {seriesId: media.id}, 
            user as User, 
            setUser
        )
        if ("error" in res)
            return setBtnState({loading: false, error: res.error})
        if ("title" in media) 
            setMedia({...media, watchlist: res as WatchListMovie})
        else 
            setMedia({...media, watchlist: res as WatchlistSeries})
        setBtnState({loading: false, error: null})
    }

    return (
        <>
            <div className={styles.buttonContainer}>
                {
                    media.watchlist === null ?
                        <button 
                            className="actionBtn"
                            onClick={handleSubmit}
                            disabled={btnState.loading}
                        >
                            Add to Watchlist
                        </button> :
                        <button 
                            className="actionBtn"
                            disabled={btnState.loading}
                            onClick={() => editWatchlistRef.current?.showModal()}
                        >
                            Edit Watchlist
                        </button>
                }
                { btnState.error &&
                    <p>{btnState.error}</p>  
                }
            </div>
            { media.watchlist !== null && <EditWatchlistDialog ref={editWatchlistRef} /> }
        </>
    )
}