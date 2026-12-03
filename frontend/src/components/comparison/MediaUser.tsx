import { Link } from "react-router";
import type { TypedMovieComparison, TypedSeriesComparison } from "../../types/mediaComparison/MediaComparison";
import styles from "./MediaUser.module.css"

export default function MediaUser({media}: {media: (TypedMovieComparison | TypedSeriesComparison)[]}) {
    return (
        <ul className={`list-reset ${styles.container}`}>
            {
                media.map(m => 
                    <li key={m.id}>
                        <Link to={`/media/${m.type == "movie" ? "movies" : m.type}/${m.id}`}>
                            <div className={styles.mediaContainer}>
                                <div>
                                    <img
                                        className="poster"
                                        // todo: add adaptive image
                                        src={m.posterPath ?
                                            `https://image.tmdb.org/t/p/w780${m.posterPath}` :
                                            undefined
                                        }
                                        alt="Series Poster"
                                    />
                                </div>
                                <h3>{m.type == "movie" ? m.title : m.name}</h3>
                                {
                                    ((m.type == "movie" && m.releaseDate) || (m.type == "series" && m.firstAirDate)) &&
                                        <p>{m.type == "movie" ? m.releaseDate : m.firstAirDate}</p>
                                }
                            </div>
                        </Link>
                        <ul className={`list-reset ${styles.userListContainer}`}>
                            {
                                m.users.map(u =>
                                    <li key={u.id} className={styles.userContainer}>
                                        <Link to={`/profile/${u.id}`}>
                                        </Link>
                                        <div className={styles.userDetails}>
                                            <img
                                                src={u.pfpPath}
                                                alt={`${u.username} profile picture`}
                                                className="profile"
                                            />
                                            <p>{u.username}</p>
                                        </div>
                                        <p aria-label="rating">{u.rating === null ? "N/A" : `${u.rating}/10`}</p>
                                    </li>
                                )
                            }
                        </ul>
                    </li>
                )
            }
        </ul>
    )
}