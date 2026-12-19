import { useContext, useEffect, useRef, useState } from "react";
import type { WatchlistCommons, WatchListMovie, WatchlistSeries } from "../../types/watchlist/Watchlist";
import Dialog from "../Dialog";
import styles from "./EditWatchlistDialog.module.css"
import DeleteWatchlistConfirmationDialog from "./DeleteWatchlistConfirmationDialog";
import type { LoadingErrorState } from "../../types/LoadingErrorState";
import handleUpdateWatchlist from "../../features/watchlist/handlers/handleUpdateWatchlist";
import removeNullType from "../../features/generic/utils/removeNullType";
import UserContext from "../../features/auth/contexts/UserContext";
import addWatchStatusType from "../../features/watchStatus/utils/addWatchStatusType";
import formatWatchStatus from "../../features/watchStatus/utils/formatWatchStatus";
import TmdbDetailsContext from "../../features/tmdb/contexts/TmdbDetailsContext";

interface Props {
    ref: React.RefObject<HTMLDialogElement | null>
}

export default function EditWatchlistDialog({ref}: Props) {
    const [media, setMedia] = removeNullType(useContext(TmdbDetailsContext))
    if (media === null)
        throw new Error("media from tmdbDetailsContext is null")
    if (media.watchlist === null)
        throw new Error("watchlist not found")
    const {user, setUser} = removeNullType(useContext(UserContext))

    const [body, setBody] = useState({
        rating: media.watchlist.rating,
        status: media.watchlist.status
    })
    const [btnState, setBtnState] = useState<LoadingErrorState>({
        loading: false,
        error: null
    })
    const watchStatusChoices = ["PLANNED", "IN_PROGRESS", "WATCHED", "DROPPED"] satisfies WatchlistCommons["status"][]

    const deleteConfirmationRef = useRef<HTMLDialogElement>(null)
        
    function handleInputChange(e: React.ChangeEvent<HTMLInputElement, HTMLInputElement>) {
        if (/^\d*\.?\d*$/.test(e.target.value))
            setBody({
                ...body, 
                rating: 
                    e.target.value === "" ? null : 
                    e.target.value === "." ? "0." :
                    e.target.value
            })
    }

    async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
        e.preventDefault()
        setBtnState({loading: true, error: null})
        if (!user)
            throw new Error("User is null")
        if (media === null)
            throw new Error("media from tmdbDetailsContext is null")
        if (media.watchlist === null)
            throw new Error("watchlist not found")
        const res = await handleUpdateWatchlist(
            "movieId" in media.watchlist ? {movieId: media.watchlist.movieId} : {seriesId: media.watchlist.seriesId},
            user,
            setUser,
            body
        )
        if ("error" in res) 
            return setBtnState({loading: false, error: res.error})
        if ("title" in media) 
            setMedia({...media, watchlist: res as WatchListMovie})
        else 
            setMedia({...media, watchlist: res as WatchlistSeries})
        setBtnState({loading: false, error: null})
        ref.current?.close()
    }

    useEffect(() => {
        // required because of race condition after successfully updating watchlist closes the form 
        if (media.watchlist !== null)
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setBody({ rating: media.watchlist.rating, status: media.watchlist.status })

        function reset() {
            if (media !== null && media.watchlist !== null)
                setBody({rating: media.watchlist.rating, status: media.watchlist.status})
            setBtnState({loading: false, error: null})
        }
        const r = ref.current
        r?.addEventListener("close", reset)
        return () => r?.removeEventListener("close", reset)
    }, [ref, media])

    return (
        <>
            <Dialog headerText="Edit Watchlist" ref={ref} disableClose={btnState.loading}>
                {/* for polish: add poster_path, title/name, year
                <div>

                </div> */}
                <form 
                    className={styles.container}
                    onSubmit={handleSubmit}
                >
                    <div className={styles.selectContainer}>
                        <label htmlFor="watch-status">Status</label>
                        <select
                            id="watch-status"
                            value={body.status}
                            onChange={(e) => setBody({...body, status: addWatchStatusType(e.target.value)})}
                            disabled={btnState.loading}
                        >
                            { watchStatusChoices.map(choice =>
                                <option key={choice} value={choice}>{formatWatchStatus(choice)}</option>
                                )
                            }
                        </select>
                    </div>
                    <div>
                        <label htmlFor="rating">Rating</label>
                        <p className="info-text">Decimal places after the 4th digit are rounded off.</p>
                        <input
                            id="rating"
                            onChange={(e) => handleInputChange(e)}
                            value={body.rating === null ? '' : body.rating}
                            inputMode="decimal"
                            placeholder="Number from 0–10 (e.g., 8, 6.7, 0.43)"
                            disabled={btnState.loading}
                        />
                    </div>
                    
                    {
                        btnState.error && <p className="error-text">{btnState.error}</p>
                    }
                    <div className={styles.buttonContainer}>
                        <button 
                            type="button"
                            onClick={() => deleteConfirmationRef.current?.showModal()}
                            disabled={btnState.loading}
                        >
                            Delete From Watchlist
                        </button>
                        <button 
                            className="actionBtn"
                            disabled={
                                btnState.loading || 
                                (media.watchlist.rating === body.rating && body.status === media.watchlist.status)
                            }
                        >
                            Save Changes
                        </button>
                    </div>
                </form>
            </Dialog>
            <DeleteWatchlistConfirmationDialog
                ref={deleteConfirmationRef} 
                parentRef={ref}
            />
        </>
    )
}