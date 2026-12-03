
import type { TypedMovie, TypedSeries } from "../TmdbPage"
import styles from "./TmdbDetails.module.css"
import WatchlistBtns from "./WatchlistBtns"

export default function MovieDetails({media}: { media: TypedSeries | TypedMovie }) {
    // for future reference based off tmdb api reference
    // const backdropSizes = ["w300", "w780", "w1280", "original"]
    // const posterSizes = "poster_sizes": ["w92", "w154", "w185", "w342", "w500", "w780", "original"]

    // TODO: ADD WATCHLIST BUTTONS
    return (
        <div className={styles.container}>
            <div>
                {
                    media.backdrop_path ?
                        <img 
                            className={styles.backdrop}
                            alt={`${media.type} backdrop`}
                            // todo: add adaptive image
                            src={`https://image.tmdb.org/t/p/w780${media.backdrop_path}`} 
                        />
                    :
                        <div className={styles.backdrop}></div>
                }
            </div>
            <section className={styles.contentContainer}>
                <div className={styles.header}>
                    <div>
                        {
                            media.poster_path &&
                                <img
                                    className={styles.poster}
                                    alt={`${media.type} poster`}
                                    // todo: add adaptive image
                                    src={`https://image.tmdb.org/t/p/w780${media.poster_path}`}
                                />
                        }
                    </div>
                    <div className={styles.headerDetails}>
                        <h2>{ media.type == "movie" ? media.title : media.name}</h2>
                        <p>
                            {
                                (media.type == "movie" && media.release_date) || (media.type == "series" && media.first_air_date) ?
                                    new Date(media.type == "movie" ? media.release_date : media.first_air_date).getFullYear() :
                                    "N/A"
                            }
                        </p>
                        <p>TMDB Score: {media.vote_average}</p>
                        <WatchlistBtns media={media}/>
                    </div>
                </div>
                <section>
                    <h2>Overview</h2>
                    <p>{media.overview ? media.overview : "No overview available."}</p>
                </section>
            </section>
            
        </div>
    )
}