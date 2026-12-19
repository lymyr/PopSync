import { useContext } from "react"
import removeNullType from "../../../features/generic/utils/removeNullType"
import styles from "./TmdbDetails.module.css"
import WatchlistBtns from "./WatchlistBtns"
import TmdbDetailsContext from "../../../features/tmdb/contexts/TmdbDetailsContext"

export default function TmdbDetails() {
    // for future reference based off tmdb api reference
    // const backdropSizes = ["w300", "w780", "w1280", "original"]
    // const posterSizes = "poster_sizes": ["w92", "w154", "w185", "w342", "w500", "w780", "original"]
    const [media] = removeNullType(useContext(TmdbDetailsContext))
    if (media == null)
        throw new Error("media returned from useContext is null")
    return (
        <div className={styles.container}>
            <div>
                {
                    media.backdropPath ?
                        <img 
                            className={styles.backdrop}
                            alt={`backdrop`}
                            // todo: add adaptive image
                            src={`https://image.tmdb.org/t/p/w780${media.backdropPath}`} 
                        />
                    :
                        <div className={styles.backdrop}></div>
                }
            </div>
            <section className={styles.contentContainer}>
                <div className={styles.header}>
                    <div>
                        {
                            media.posterPath &&
                                <img
                                    className={styles.poster}
                                    alt={`poster`}
                                    // todo: add adaptive image
                                    src={`https://image.tmdb.org/t/p/w780${media.posterPath}`}
                                />
                        }
                    </div>
                    <div className={styles.headerDetails}>
                        <h2>{ "title" in media ? media.title : media.name}</h2>
                        <p>
                            {
                                ("title" in media && media.releaseDate) || ("name" in media && media.firstAirDate) ?
                                    new Date("title" in media ? media.releaseDate : media.firstAirDate).getFullYear() :
                                    "N/A"
                            }
                        </p>
                        <p>TMDB Score: {media.voteAverage}</p>
                        { "watchlist" in media && <WatchlistBtns /> }
                        
                    </div>
                </div>
                <section>
                    <h3>Overview</h3>
                    <p>{media.overview ? media.overview : "No overview available."}</p>
                </section>
            </section>
            
        </div>
    )
}