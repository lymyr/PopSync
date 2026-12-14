import { useContext, useEffect, useState } from "react";
import Dialog from "../Dialog";
import styles from "./DeleteWatchlistConfirmationDialog.module.css"
import removeNullType from "../../features/generic/utils/removeNullType";
import UserContext from "../../features/auth/contexts/UserContext";
import type { LoadingErrorState } from "../../types/LoadingErrorState";
import handleRemoveWatchlist from "../../features/watchlist/handlers/handleRemoveWatchlist";
import type { WatchListMovie, WatchlistSeries } from "../../types/watchlist/Watchlist";

type Id = Pick<WatchListMovie, "movieId"> | Pick<WatchlistSeries, "seriesId">

interface Props {
    ref: React.RefObject<HTMLDialogElement | null>
    parentRef?: React.RefObject<HTMLDialogElement | null>
    id: Id,
    setWatchlist: React.Dispatch<React.SetStateAction<WatchListMovie | WatchlistSeries | null>>
}

export default function DeleteWatchlistConfirmationDialog({ref, id, parentRef, setWatchlist}: Props) {
    const [isChecked, setIsChecked] = useState(false)
    const [buttonState, setButtonState] = useState<LoadingErrorState>({
        loading: false,
        error: null
    })
    const {user, setUser} = removeNullType(useContext(UserContext));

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
                        onClick={async () => {
                            if (user === null)
                                throw new Error("not logged in")
                            setButtonState({loading: true, error: null})
                            const error = await handleRemoveWatchlist(id, user, setUser)
                            if (error)
                                setButtonState({loading: false, error: error})
                            else {
                                setButtonState({loading: false, error: null})
                                setWatchlist(null)
                                ref.current?.close()
                                parentRef?.current?.close()
                            }
                        }}
                    >
                        Yes
                    </button>
                </div>
            </div>
        </Dialog>
    )
}