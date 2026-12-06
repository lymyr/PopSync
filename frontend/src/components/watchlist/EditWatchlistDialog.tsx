import { useContext, useRef, useState } from "react";
import type { TypedMovie, TypedSeries } from "../../pages/tmdbDetails/TmdbPage";
import type { TypedWlMovie, TypedWlSeries } from "../../types/watchlist/Watchlist";
import Dialog from "../Dialog";
import styles from "./EditWatchlistDialog.module.css"
import DeleteWatchlistConfirmationDialog from "./DeleteWatchlistConfirmationDialog";
import type { LoadingErrorState } from "../../types/LoadingErrorState";
import handleUpdateWatchlist from "../../features/watchlist/handlers/handleUpdateWatchlist";
import removeNullType from "../../features/generic/utils/removeNullType";
import UserContext from "../../features/auth/contexts/UserContext";

interface Props {
    ref: React.RefObject<HTMLDialogElement | null>
    media: TypedMovie | TypedSeries
    watchlist: TypedWlMovie | TypedWlSeries | null
    setWatchlist: React.Dispatch<React.SetStateAction<TypedWlMovie | TypedWlSeries | null>>
}

export default function EditWatchlistDialog({ref, watchlist, setWatchlist}: Props) {
    if (watchlist === null)
        throw new Error("watchlist not found")
    const {user, setUser} = removeNullType(useContext(UserContext))

    const [body, setBody] = useState({
        hasWatched: watchlist.hasWatched,
        rating: watchlist.rating
    })
    const [btnState, setBtnState] = useState<LoadingErrorState>({
        loading: false,
        error: null
    })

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

    return (
        <>
            <Dialog headerText="Edit Watchlist" ref={ref} disableClose={btnState.loading}>
                {/* for polish: add poster_path, title/name, year
                <div>

                </div> */}
                <form 
                    className={styles.container}
                    onSubmit={async (e) => {
                        e.preventDefault()
                        setBtnState({loading: true, error: null})
                        if (!user)
                            throw new Error("User is null")
                        const res = await handleUpdateWatchlist(
                            watchlist.type, 
                            watchlist.type == "movie" ? watchlist.movieId : watchlist.seriesId,
                            user,
                            setUser,
                            body.hasWatched,
                            body.rating
                        )
                        if (res.type == "error") 
                            return setBtnState({loading: false, error: res.error})
                        setWatchlist(res)
                        setBtnState({loading: false, error: null})
                        ref.current?.close()
                    }}
                >
                    <div>
                        {/* todo: make id into hasWatched-{id} in case of rendering this within
                        a list of watchlist */}
                        <input 
                            type="checkbox" 
                            id="hasWatched"
                            onChange={() => setBody({...body, hasWatched: !body.hasWatched})}
                            checked={body.hasWatched}
                            disabled={btnState.loading}
                        />
                        <label htmlFor="hasWatched">Watched</label>
                    </div>
                    <div>
                        <label htmlFor="rating">Rating</label>
                        <input 
                            id="rating"
                            onChange={(e) => handleInputChange(e)}
                            value={body.rating === null ? '' : body.rating}
                            inputMode="decimal"
                            placeholder="Number from 0–10 (e.g., 8, 6.7, 0.43)"
                            disabled={btnState.loading}
                        />
                        <p>Decimal places after the 4th digit are rounded off.</p>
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
                            disabled={btnState.loading || 
                                (watchlist.rating === body.rating && body.hasWatched === watchlist.hasWatched)
                            }
                        >
                            Save Changes
                        </button>
                    </div>
                    
                </form>
            </Dialog>
            <DeleteWatchlistConfirmationDialog 
                media={{
                    type: watchlist.type,
                    id: watchlist.type == "movie" ? watchlist.movieId : watchlist.seriesId
                }}
                setWatchlist={setWatchlist}
                ref={deleteConfirmationRef} 
                parentRef={ref}
            />
        </>
    )
}