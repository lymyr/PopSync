import React, { useContext, useEffect, useState } from "react";
import HeaderSection from "../../components/HeaderSection";
import removeNullType from "../../features/generic/utils/removeNullType";
import UserContext from "../../features/auth/contexts/UserContext";
import useFetchUserWatchlist from "../../features/watchlist/hooks/useFetchUserWatchlist";
import SectionText from "../../components/SectionText";
import MediaUser from "../../components/comparison/MediaUser";
import { useParams, useSearchParams } from "react-router";
import type { MovieComparison, SeriesComparison } from "../../types/mediaComparison/MediaComparison";
import formatWatchStatus from "../../features/watchStatus/utils/formatWatchStatus";
import { watchStatuses } from "../../features/watchStatus/utils/WatchStatuses";
import isValidWatchStatus from "../../features/watchStatus/utils/isValidWatchStatus";

interface LastIds {
    movie: string | null;
    series: string | null;
}

export default function WatchlistPage() {
    const {user, setUser} = removeNullType(useContext(UserContext))
    if (user === null)
        throw new Error("You are not logged in")

    const params = useParams()
    const [searchParams, setSearchParams] = useSearchParams();
    const [mediaList, setMediaList] = useState<(MovieComparison | SeriesComparison)[]>([])
    const [lastIds, setLastIds] = useState<LastIds>({
        movie: null,
        series: null
    })
    const [searchQueryInput, setSearchQueryInput] = useState("")
    const [searchInputTimeoutId, setSearchInputTimeoutId] = useState<number>()
    
    const {data, error, loading} = useFetchUserWatchlist(
        params.id !== undefined ? params.id : user.id, 
        setUser, 
        searchParams.get("status"),
        searchParams.get("search"), 
        lastIds
    )

    function resetList() {
        clearTimeout(searchInputTimeoutId)
        setMediaList([])
        setLastIds({movie: null, series: null})
    }

    function handleStatusChange(e: React.ChangeEvent<HTMLSelectElement>) {
        if (isValidWatchStatus(e.target.value.toUpperCase()))
            setSearchParams((searchParams) => {
                searchParams.set("status", e.target.value.toLowerCase())
                return searchParams
            })
        else
            setSearchParams((searchParams) => {
                searchParams.delete("status")
                return searchParams
            })
    }

    function handleSearch(searchInput: string, timeout=450) {
        setSearchQueryInput(searchInput)
        clearTimeout(searchInputTimeoutId)
        setSearchInputTimeoutId(
            setTimeout(() => {
                if (searchInput.trim() != "")
                    setSearchParams((searchParams) => {
                        searchParams.set("search", searchInput)
                        return searchParams
                    })
                else
                    setSearchParams((searchParams) => {
                        searchParams.delete("search")
                        return searchParams
                    })
            }, timeout)
        )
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchParams])

    const defaultSelectOpt = "All Statuses"
    return (
        <>
            <HeaderSection title={`watchlist`}>
                <form onSubmit={(e) => e.preventDefault()}>
                    <div>
                        <label htmlFor="status-filter">Status Filter</label>
                        <select 
                            id="status-filter"
                            onChange={handleStatusChange}
                            value={(() => {
                                const status = searchParams.get("status")
                                return status && isValidWatchStatus(status.toUpperCase()) ? status.toUpperCase() : defaultSelectOpt
                            })()}
                        >
                            <option>{defaultSelectOpt}</option>
                            { watchStatuses.map(s => 
                                <option key={s} value={s}>{formatWatchStatus(s)}</option>
                            )}
                        </select>
                    </div>
                    <div>
                        <label htmlFor="search-watchlist">Search</label>
                        <input 
                            id="search-watchlist"
                            onChange={(e) => handleSearch(e.target.value)}
                            onSubmit={(e) => handleSearch(e.target.value, 0)}
                            value={searchQueryInput}
                        />
                    </div>
                </form>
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