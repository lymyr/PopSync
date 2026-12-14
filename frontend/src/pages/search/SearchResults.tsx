import { useLocation, useParams } from "react-router";
import HeaderSection from "../../components/HeaderSection";
import { useEffect, useState } from "react";
import TmdbResults from "./components/TmdbResults";
import SectionText from "../../components/SectionText";
import UserResults, { type UserSearchResult } from "./components/UserResults";
import type { TmdbMovieSearch } from "../../types/tmdb/Movies";
import type {  TmdbSeriesSearch } from "../../types/tmdb/Series";

export interface State {
    loading: boolean;
    error: string | null;
}

export type SearchState = {
    results: TmdbMovieSearch[] | TmdbSeriesSearch[] | UserSearchResult[];
    canFetch: boolean;
    page: number;
    lastUserId: number | null;
}

export default function SearchResults() {
    const param = useParams()
    if (param.filter === undefined)
        throw new Error("filter param is undefined")
    if (!(param.filter == "series" || param.filter == "movies" || param.filter == "users"))
        throw new Error(`unknown filter param: ${param.filter}`)

    const loc = useLocation()
    const searchQ = new URLSearchParams(loc.search).get("query")
    if (typeof searchQ != "string")
        throw new Error("search query is undefined")
    
    const headerText = param.filter.split("").map((c, i) => {
        if (i == 0)
            return c.toUpperCase()
        return c
    }).join("")

    const [searchState, setSearchState] = useState<SearchState>({
        results: [],
        canFetch: true,
        lastUserId: null,
        page: 1
    })

    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setLoading(true)
        setSearchState({
            results: [],
            canFetch: true,
            lastUserId: null,
            page: 1
        })
    }, [loc.search, param.filter])

    return (
        <HeaderSection title={`${headerText} Results`}>
            {
                param.filter != "users" ?
                    <TmdbResults
                        searchState={searchState}
                        setSearchState={setSearchState}
                        filter={param.filter}
                        searchQ={searchQ}
                        loading={loading}
                        error={error}
                        setLoading={setLoading}
                        setError={setError}
                    />
                    :
                    <UserResults 
                        searchState={searchState}
                        setSearchState={setSearchState}
                        searchQ={searchQ}
                        loading={loading}
                        error={error}
                        setLoading={setLoading}
                        setError={setError}
                    />
            }
            {
                error ? 
                    <SectionText text={error}/> :
                loading ? 
                    <SectionText text={"Loading..."}/> :
                searchState.canFetch && 
                    <button onClick={() => {
                        if (!(param.filter == "series" || param.filter == "movies" || param.filter == "users"))
                            throw new Error(`unknown filter param: ${param.filter}`)
                        if (param.filter != "users")
                            setSearchState({...searchState, page: searchState.page+1})
                        else
                            setSearchState({...searchState, lastUserId: searchState.results[searchState.results.length-1].id})
                    }}>
                        Load more results
                    </button>
            }
        </HeaderSection>
    )
}