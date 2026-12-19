import { useRef } from "react";
import type { WatchGroupMovie, WatchGroupSeries } from "../../../../types/watchGroup/WatchGroupMedia";
import EditMediaDialog from "./mediaListItemSubComponents/EditMediaDialog";
import styles from "./MediaListItem.module.css"
import { Link, useParams } from "react-router";

interface Props {
    media: WatchGroupMovie | WatchGroupSeries
    isAdmin?: undefined | null | boolean
}

export default function MediaListItem({media, isAdmin} : Props) {
    const ref = useRef<HTMLDialogElement>(null)
    const params = useParams()
    return (
        <li className={styles.container}>
             <Link 
                to={`/watch-groups/${params.id}/${"series" in media ? "series" : "movies"}/${"series" in media ? media.series.id : media.movie.id}`}
                state={{mediaCache: "series" in media ? media.series : media.movie}}
            />
            <div className={styles.posterContainer}>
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