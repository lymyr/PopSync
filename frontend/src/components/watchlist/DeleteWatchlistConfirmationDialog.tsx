import { useContext, useEffect, useState } from "react";
import Dialog from "../Dialog";
import styles from "./DeleteWatchlistConfirmationDialog.module.css"
import removeNullType from "../../features/generic/utils/removeNullType";
import UserContext from "../../features/auth/contexts/UserContext";
import type { LoadingErrorState } from "../../types/LoadingErrorState";
import handleRemoveWatchlist from "../../features/watchlist/handlers/handleRemoveWatchlist";
import TmdbDetailsContext from "../../features/tmdb/contexts/TmdbDetailsContext";

interface Props {
    ref: React.RefObject<HTMLDialogElement | null>
    parentRef?: React.RefObject<HTMLDialogElement | null>
}

export default function DeleteWatchlistConfirmationDialog({ref, parentRef}: Props) {
    const [media, setMedia] = removeNullType(useContext(TmdbDetailsContext))
    if (media === null)
        throw new Error("media from tmdbDetailsContext is null")
    if (media.watchlist === null)
        throw new Error("watchlist not found")
    const [isChecked, setIsChecked] = useState(false)
    const [buttonState, setButtonState] = useState<LoadingErrorState>({
        loading: false,
        error: null
    })
    const {user, setUser} = removeNullType(useContext(UserContext));

    async function handleSubmit() {
        if (user === null)
            throw new Error("not logged in")
        if (media === null)
            throw new Error("media from tmdbDetailsContext is null")
        if (media.watchlist === null)
            throw new Error("watchlist not found")
        setButtonState({loading: true, error: null})
        const error = await handleRemoveWatchlist(
            "seriesId" in media.watchlist ? {seriesId: media.watchlist.seriesId} : {movieId: media.watchlist.movieId}, 
            user, 
            setUser
        )
        if (error)
            setButtonState({loading: false, error: error})
        else {
            setButtonState({loading: false, error: null})
            setMedia({...media, watchlist: null})
            ref.current?.close()
            parentRef?.current?.close()
        }
    }

    useEffect(() => {
        function setCheckedToFalse() { setIsChecked(false); }
        const modal = ref.current;
        modal?.addEventListener("close", setCheckedToFalse)
        return () => modal?.removeEventListener("close", setCheckedToFalse)
    }, [ref])

    return (
        <Dialog headerText="Delete Watchlist" ref={ref} disableClose={buttonState.loading}>
            <div className={styles.container}>
                <div>
                    <input 
                        type="checkbox" 
                        id="confirm-delete-watchlist"
                        checked={isChecked}
                        onChange={() => setIsChecked(!isChecked)}
                        disabled={buttonState.loading}
                    />
                    <label htmlFor="confirm-delete-watchlist">
                        Are you sure you want to delete this media from your watchlist?
                        This action will remove all your data related to this media.
                    </label>
                </div>
                {
                    buttonState.error && <p>{buttonState.error}</p>
                }
                <div>
                    <button 
                        type="button"
                        onClick={() => ref.current?.close()}
                        disabled={buttonState.loading}
                    >
                        Cancel
                    </button>
                    <button 
                        className="negativeActionBtn" 
                        type="button"
                        disabled={!isChecked || buttonState.loading}
                        onClick={handleSubmit}
                    >
                        Yes
                    </button>
                </div>
            </div>
        </Dialog>
    )
}