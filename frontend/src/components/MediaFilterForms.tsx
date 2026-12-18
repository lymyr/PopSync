import { useSearchParams } from "react-router";
import isValidWatchStatus from "../features/watchStatus/utils/isValidWatchStatus";
import { watchStatuses } from "../features/watchStatus/utils/WatchStatuses";
import formatWatchStatus from "../features/watchStatus/utils/formatWatchStatus";
import { useState } from "react";
import styles from "./MediaFilterForms.module.css"

export default function MediaFilterForms() {
    const [searchParams, setSearchParams] = useSearchParams();
    const [searchQueryInput, setSearchQueryInput] = useState(searchParams.get("search") || "")
    const [searchInputTimeoutId, setSearchInputTimeoutId] = useState<number>()
    const defaultSelectOpt = "All Statuses"
    
    function handleStatusChange(e: React.ChangeEvent<HTMLSelectElement>) {
        clearTimeout(searchInputTimeoutId)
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
    return (
        <form onSubmit={(e) => e.preventDefault()} className={styles.container}>
            <div>
                <label htmlFor="search-watchlist">Search</label>
                <input 
                    id="search-watchlist"
                    onChange={(e) => handleSearch(e.target.value)}
                    onSubmit={(e) => handleSearch(e.target.value, 0)}
                    value={searchQueryInput}
                />
            </div>
            <div>
                <label htmlFor="status-filter">Filter</label>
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
        </form>
    )
}