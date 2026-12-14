import { useContext, useRef, useState } from "react"
import removeNullType from "../../../features/generic/utils/removeNullType"
import handleAddWatchlist from "../../../features/watchlist/handlers/handleAddWatchlist"
import type { TypedMovie, TypedSeries } from "../TmdbPage"
import styles from "./WatchlistBtns.module.css"
import UserContext, { type User } from "../../../features/auth/contexts/UserContext"
import type { LoadingErrorState } from "../../../types/LoadingErrorState"
import EditWatchlistDialog from "../../../components/watchlist/EditWatchlistDialog"
import type { WatchListMovie, WatchlistSeries } from "../../../types/watchlist/Watchlist"

export default function WatchlistBtns({media}: {media: TypedMovie | TypedSeries}) {
    const {user, setUser} = removeNullType(useContext(UserContext))
    const [btnState, setBtnState] = useState<LoadingErrorState>({
        loading: false,
        error: null
    })
    const [watchlist, setWatchlist] = useState<WatchListMovie | WatchlistSeries | null>(media.watchlist)

    const editWatchlistRef = useRef<HTMLDialogElement>(null)

    return (
        <>
            <div className={styles.buttonContainer}>
                {
                    watchlist === null ?
                        <button 
                            className="actionBtn"
                            onClick={async () => {
                                setBtnState({loading: true, error: null})
                                const res = await handleAddWatchlist(
                                    "title" in media ? 
                                        {movieId: media.id} : {seriesId: media.id}, 
                                    user as User, 
                                    setUser
                                )
                                if ("error" in res)
                                    setBtnState({loading: false, error: res.error})
                                else {
                                    setBtnState({loading: false, error: null})
                                    setWatchlist(res)
                                }
                            }}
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
            {
                watchlist !== null &&
                    <EditWatchlistDialog 
                        ref={editWatchlistRef}
                        media={media}
                        watchlist={watchlist}
                        setWatchlist={setWatchlist}
                    />
            }
        </>
    )
}