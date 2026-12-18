import { useRef } from "react";
import type { WatchGroupMovie, WatchGroupSeries } from "../../../../types/watchGroup/WatchGroupMedia";
import EditMediaDialog from "./mediaListItemSubComponents/EditMediaDialog";

interface Props {
    media: WatchGroupMovie | WatchGroupSeries
    isAdmin?: undefined | null | boolean
}

export default function MediaListItem({media, isAdmin} : Props) {
    const ref = useRef<HTMLDialogElement>(null)
    return (
        <li>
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
            <p className="info-text">last updated: {media.dateUpdated}</p>
            <p className="info-text">date added: {media.dateAdded}</p>
            { isAdmin && 
                <>
                    <button onClick={() => ref.current?.showModal()}>Edit</button>
                    <EditMediaDialog media={media} ref={ref} />
                </>
            }
        </li>
    )
}