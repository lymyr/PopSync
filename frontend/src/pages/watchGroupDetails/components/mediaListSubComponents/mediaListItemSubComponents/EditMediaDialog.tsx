import { useContext, useRef, useState, type RefObject } from "react";
import Dialog from "../../../../../components/Dialog";
import type { WatchGroupMovie, WatchGroupSeries } from "../../../../../types/watchGroup/WatchGroupMedia";
import styles from "./EditMediaDialog.module.css"
import { watchStatuses } from "../../../../../features/watchStatus/utils/WatchStatuses";
import formatWatchStatus from "../../../../../features/watchStatus/utils/formatWatchStatus";
import type { WatchlistCommons } from "../../../../../types/watchlist/Watchlist";
import addWatchStatusType from "../../../../../features/watchStatus/utils/addWatchStatusType";
import removeNullType from "../../../../../features/generic/utils/removeNullType";
import WatchGroupMediaListContext from "../../../../../features/watchGroup/contexts/WatchGroupMediaListContext";
import type { LoadingErrorState } from "../../../../../types/LoadingErrorState";
import useContextUser from "../../../../../features/auth/hooks/useContextUser";
import authFetch from "../../../../../features/auth/utils/authFetch";
import { useParams, useSearchParams } from "react-router";
import type { ValidationError } from "../../../../../types/ValidationError";
import ConfirmationDialog from "../../../../../components/ConfirmationDialog";

interface Props {
    media: WatchGroupMovie | WatchGroupSeries;
    ref: RefObject<HTMLDialogElement | null>;
}

interface State extends LoadingErrorState {
    isSaved: boolean
}

export default function EditMediaDialog({ref, media} : Props) {
    const mediaListContext = removeNullType(useContext(WatchGroupMediaListContext))
    const {setUser} = useContextUser()
    const [wgMedia, setWgMedia] = mediaListContext
    const [selectedStatus, setSelectedStatus] = useState<WatchlistCommons["status"]>(media.status)
    const [state, setState] = useState<State>({loading: false, error: null, isSaved: false})
    const [deleteConfirmState, setDeleteConfirmState] = useState<LoadingErrorState>({loading: false, error: null})
    const deleteConfirmDialogRef = useRef<HTMLDialogElement>(null)
    const params = useParams()
    const [searchParams] = useSearchParams()

    async function handleUpdate() {
        try {
            setState({loading: true, error: null, isSaved: false})
            const res = await authFetch(`/v1/watchgroups/${params.id}/${"series" in media ? "series" : "movies"}/${"series" in media ? media.series.id : media.movie.id}`, setUser, {method: "put"}, JSON.stringify({status: selectedStatus}))
            if (!res.ok) {
                if (res.headers.get("content-type")?.includes("application/json")) {
                    const json = await res.json() as ValidationError
                    if (json.validationErrors?.status)
                        throw new Error(json.validationErrors.status.msg)
                    if (json.validationErrors?.id)
                        throw new Error(json.validationErrors.id.msg)
                    if (json.validationErrors?.seriesId)
                        throw new Error(json.validationErrors.seriesId.msg)
                    if (json.validationErrors?.movieId)
                        throw new Error(json.validationErrors.movieId.msg)
                }
                throw new Error("Something went wrong")
            }
            const json = await res.json() as {data: Omit<WatchGroupMovie | WatchGroupSeries, "series" | "movie" | "seriesId" | "movieId">}
            if (searchParams.get("status") !== null && searchParams.get("status")?.toUpperCase() != json.data.status)
                setWgMedia(wgMedia.filter(m => 
                    ("series" in m && "movie" in media ) || 
                    ("series" in m && "series" in media && m.series.id != media.series.id) ||
                    ("movie" in m && "movie" in media && m.movie.id != media.movie.id)
                ))
            else
                setWgMedia(wgMedia.map(m => {
                    if ("series" in m && "series" in media) {
                        if (m.series.id == media.series.id)
                            return {
                                ...m,
                                dateUpdated: json.data.dateUpdated,
                                status: json.data.status
                            }
                    }
                    else if ("movie" in m && "movie" in media) {
                        if (m.movie.id == media.movie.id)
                            return {
                                ...m,
                                dateUpdated: json.data.dateUpdated,
                                status: json.data.status
                            }
                    }
                    return m
                }))
            setState({loading: false, error: null, isSaved: true})
        }
        catch(e) {
            if (e instanceof Error)
                setState({loading: false, error: e.message, isSaved: false})
            else
                setState({loading: false, error: "Something went wrong", isSaved: false})
        }
    }

    async function handleDelete() {
        try {
            setDeleteConfirmState({loading: true, error: null})
            const res = await authFetch(`/v1/watchgroups/${params.id}/${"series" in media ? "series" : "movies"}/${"series" in media ? media.series.id : media.movie.id}`, setUser, {method: "delete"})
            if (!res.ok) {
                if (res.headers.get("content-type")?.includes("application/json")) {
                    const json = await res.json() as ValidationError
                    if (json.validationErrors?.id)
                        throw new Error(json.validationErrors.id.msg)
                    if (json.validationErrors?.seriesId)
                        throw new Error(json.validationErrors.seriesId.msg)
                    if (json.validationErrors?.movieId)
                        throw new Error(json.validationErrors.movieId.msg)
                }
                throw new Error("Something went wrong")
            }
            setWgMedia(wgMedia.filter(m => 
                ("series" in m && "movie" in media ) || 
                ("series" in m && "series" in media && m.series.id != media.series.id) ||
                ("movie" in m && "movie" in media && m.movie.id != media.movie.id)
            ))
            setDeleteConfirmState({loading: false, error: null})
        }
        catch(e) {
            if (e instanceof Error)
                setDeleteConfirmState({loading: false, error: e.message})
            else
                setDeleteConfirmState({loading: false, error: "Something went wrong"})
        }
    }

    return (
        <>
            <ConfirmationDialog 
                text={`Are you sure you want to remove "${"series" in media ? media.series.name : media.movie.title}" from your watch group?`} 
                onConfirm={handleDelete} 
                state={deleteConfirmState} 
                headerText={"Confirm removal"} 
                ref={deleteConfirmDialogRef}
                negative={true}
            />
            <Dialog headerText="Edit" ref={ref} disableClose={state.loading}>
                <div className={styles.container}>
                    <div className={styles.mediaContainer}>
                        <button disabled={state.loading} onClick={() => deleteConfirmDialogRef.current?.showModal()}>Delete</button>
                        <div>
                            <img
                                alt="Poster"
                                className="poster"
                                src={
                                    "series" in media ?
                                        ( media.series.posterPath ?
                                            `https://image.tmdb.org/t/p/w780/${media.series.posterPath}` :
                                            undefined
                                        ) :
                                        ( media.movie.posterPath ?
                                            `https://image.tmdb.org/t/p/w780/${media.movie.posterPath}` :
                                            undefined
                                        )
                                }
                            />
                        </div>
                        <p>{"series" in media ? media.series.name : media.movie.title}</p>
                        <p>{"series" in media ? media.series.firstAirDate : media.movie.releaseDate}</p>
                    </div>
                    <div>
                        <label 
                            htmlFor={"series" in media ? 
                                `series-status-${media.series.id}` : 
                                `movie-status-${media.movie.id}`
                            }
                        >
                            Status
                        </label>
                        <select
                            id={"series" in media ? 
                                `series-status-${media.series.id}` : 
                                `movie-status-${media.movie.id}`
                            }
                            value={selectedStatus}
                            onChange={(e) => setSelectedStatus(addWatchStatusType(e.target.value))}
                            disabled={state.loading}
                        >
                            { watchStatuses.map(s => 
                                <option value={s} key={s}>{formatWatchStatus(s)}</option>
                            )}
                        </select>
                    </div>
                    { state.error ? 
                        <p className="error-text">{state.error}</p> :
                      state.isSaved &&
                        <p className="info-text">Saved</p>
                    }
                    <div>
                        <button disabled={state.loading} onClick={() => ref.current?.close()}>Cancel</button>
                        <button className="actionBtn" disabled={state.loading || media.status == selectedStatus} onClick={handleUpdate}>Save</button>
                    </div>
                </div>
            </Dialog>
        </>
        
    )
}