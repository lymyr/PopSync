import SectionText from "../../../components/SectionText"
import type { TypedMovieComparison, TypedSeriesComparison } from "../../../types/mediaComparison/MediaComparison"

export default function Watchlist({media}: {media: (TypedMovieComparison | TypedSeriesComparison)[]}) {
    return (
        <section>
            <h2>Series</h2>
            {
                media.length < 1 ? 
                    <SectionText text="Nothing added yet." /> :
                    <ul className="list-reset">
                        {
                            media.map(m => 
                                <li key={m.id}>
                                    <div>
                                        <img
                                            // todo: add adaptive image
                                            src={m.posterPath ? 
                                                `https://image.tmdb.org/t/p/w780${m.posterPath}` : 
                                                undefined
                                            }
                                            alt="Series Poster"
                                        />
                                        <p>{m.type == "movie" ? m.title : m.name}</p>
                                        {
                                            ((m.type == "movie" && m.releaseDate) || (m.type == "series" && m.firstAirDate)) &&
                                                <p>{m.type == "movie" ? m.releaseDate : m.firstAirDate}</p>
                                        }
                                    </div>
                                    <ul className="list-reset">
                                        {
                                            m.users.map(u =>
                                                <ul key={u.id} className="list-reset">
                                                    <li>
                                                        <div>
                                                            <img 
                                                                src={u.pfpPath} 
                                                                alt={`${u.username} profile picture`}
                                                            />
                                                        </div>
                                                        <p>{u.username}</p>
                                                        <p>{u.rating === null ? "N/A" : `${u.rating}/10`}</p>
                                                    </li>
                                                </ul>
                                            )
                                        }
                                    </ul>
                                </li>
                            )
                        }
                    </ul>
                
            }
        </section>
    )
}