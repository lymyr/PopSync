import { useContext, useEffect, useState } from "react";
import HeaderSection from "../../components/HeaderSection";
import removeNullType from "../../features/generic/utils/removeNullType";
import UserContext from "../../features/auth/contexts/UserContext";
import useFetchUserWatchlist from "../../features/watchlist/hooks/useFetchUserWatchlist";
import SectionText from "../../components/SectionText";
import MediaUser from "../../components/comparison/MediaUser";
import { useParams, useSearchParams } from "react-router";
import type { MovieComparison, SeriesComparison } from "../../types/mediaComparison/MediaComparison";
import MediaFilterForms from "../../components/MediaFilterForms";

interface LastIds {
    movie: string | null;
    series: string | null;
}

export default function WatchlistPage() {
    const {user, setUser} = removeNullType(useContext(UserContext))
    if (user === null)
        throw new Error("You are not logged in")

    const params = useParams()
    const [searchParams] = useSearchParams();
    const [mediaList, setMediaList] = useState<(MovieComparison | SeriesComparison)[]>([])
    const [lastIds, setLastIds] = useState<LastIds>({
        movie: null,
        series: null
    })
    
    const {data, error, loading} = useFetchUserWatchlist(
        params.id !== undefined ? params.id : user.id, 
        setUser, 
        searchParams.get("status"),
        searchParams.get("search"), 
        lastIds
    )

    function resetList() {
        setMediaList([])
        setLastIds({movie: null, series: null})
    }

    const [exhausted, setExhausted] = useState(true)
    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setMediaList([
            ...mediaList,
            ...data.movies,
            ...data.series
        ])
        // sync with services/compareWatchlist.ts RawQueries.maxReturn
        if (data.movies.length < 20 && data.series.length < 20)
            setExhausted(true)
        else
            setExhausted(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [data])

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        resetList() // makes sure it clears media list every time URLSearchParams change
    }, [searchParams])

    return (
        <>
            <HeaderSection title={`watchlist`}>
                <MediaFilterForms />
                <section>
                    <h2>Media</h2>
                    {
                        mediaList.length > 0 ?
                            <MediaUser media={mediaList}/> :
                        !error && !loading &&
                            <SectionText text={searchParams.get("search") ? "No results found." : "Nothing added yet." }/>     
                    }
                    {
                        error ?
                            <SectionText text={error} /> :
                        loading ?
                            <SectionText text={"Loading..."} /> :
                        !exhausted &&
                            <div>
                                <button
                                    onClick={() => {
                                        setLastIds({
                                            movie: data.movies.at(-1)?.id.toString() || null,
                                            series: data.series.at(-1)?.id.toString() || null
                                        })
                                    }}
                                >
                                    Load More
                                </button>
                            </div>
                    }
                </section>
            </HeaderSection>
        </>
    )
}