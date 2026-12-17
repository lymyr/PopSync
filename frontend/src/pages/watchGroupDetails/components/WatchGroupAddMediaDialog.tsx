import { useState, type ChangeEvent } from "react";
import styles from "./WatchGroupAddMediaDialog.module.css"
import type { SearchData } from "../../../components/SearchBar";
import type { TmdbMovieSearch } from "../../../types/tmdb/Movies";
import type { TmdbSeriesSearch } from "../../../types/tmdb/Series";
import useContextUser from "../../../features/auth/hooks/useContextUser";
import type { LoadingErrorState } from "../../../types/LoadingErrorState";
import handleFetchMedia from "../../../features/tmdb/handlers/handleFetchMedia";
import Dialog from "../../../components/Dialog";
import SearchBar from "../../../components/SearchBar";
import WatchGroupMediaItem from "./addMediaSubComponents/WatchGroupMediaItem";
import type { WatchGroupMovie, WatchGroupSeries } from "../../../types/watchGroup/WatchGroupMedia";

interface Props {
    ref: React.RefObject<HTMLDialogElement | null>
    wgMedia: (WatchGroupMovie | WatchGroupSeries)[];
    setWgMedia: React.Dispatch<React.SetStateAction<(WatchGroupMovie | WatchGroupSeries)[]>>
}

interface ExcludedSearchData extends SearchData {
    filter: Exclude<SearchData["filter"], "users">;
    page: number
}

interface TmdbRes {
    canFetch: boolean;
    data: TmdbMovieSearch[] | TmdbSeriesSearch[]
}

export default function WatchGroupAddMediaDialog({ref, wgMedia, setWgMedia}: Props) {
    const {setUser} = useContextUser()

    const [state, setState] = useState<LoadingErrorState>({ loading: false, error: null })
    const [innerLoading, setInnerLoading] = useState<boolean>(false)
    const [searchData, setSearchData] = useState<ExcludedSearchData>({
        search: "",
        filter: "movies",
        page: 2 // look ahead in order for "show more" button to work properly
    })
    const [tmdbRes, setTmdbRes] = useState<TmdbRes>({
        data: [],
        canFetch: false
    })

    function handleSelectChange(e: ChangeEvent<HTMLSelectElement>) {
        switch (e.target.value) {
            case "movies":
            case "series":
                setSearchData({...searchData, filter: e.target.value})
        }
    }
    function handleInputChange(e: ChangeEvent<HTMLInputElement>) {
        setSearchData({...searchData, search: e.target.value})
    }
    async function handleSearch(clear=true) {
        if (searchData.search == "")
            return
        if (clear) {
            setTmdbRes({data: [], canFetch: false})
            setSearchData({...searchData, page: 2})
        }
        setState({loading: true, error: null})
        const res = await handleFetchMedia(
            searchData.search, 
            clear ? "1" : searchData.page.toString(), // see useState comment
            searchData.filter, 
            setUser
        )
        
        if (!("error" in res)) {
            setTmdbRes({...res, data: clear ? res.data : [...tmdbRes.data, ...res.data] as TmdbRes["data"]})
            setState({loading: false, error: null})
            return 
        }
        setState({loading: false, error: res.error.message})
    }

    return (
        <Dialog headerText="Add Media" ref={ref}>
            <div className={styles.container}>
                <form 
                    className={styles.formContainer}
                    onSubmit={(e) => {
                        e.preventDefault()
                        handleSearch()
                    }}
                >
                    <SearchBar
                        id="wg-media"
                        selectValues={["series", "movies"]}
                        searchData={searchData}
                        selectOnChange={handleSelectChange}
                        inputOnChange={handleInputChange}
                    />
                    <button>Enter</button>
                </form>
                <div className={styles.resultsContainer}>
                    {
                        tmdbRes.data.length > 0 &&
                            <ul className="list-reset">
                                { tmdbRes.data.map((data) =>
                                    <li key={data.id}>
                                        <WatchGroupMediaItem 
                                            data={data} 
                                            wgMedia={wgMedia} 
                                            setWgMedia={setWgMedia}
                                            loading={innerLoading}
                                            setLoading={setInnerLoading}
                                        />
                                    </li>
                                )}
                            </ul>
                    }
                    {
                        state.error ?
                            <p className="info-text">{state.error}</p> :
                        state.loading ?
                            <p className="info-text">Loading...</p> :
                        tmdbRes.canFetch &&
                            <button onClick={() => {
                                setSearchData({...searchData, page: searchData.page + 1})
                                handleSearch(false)
                            }}>
                                Show More
                            </button>
                    }
                </div>
            </div>
        </Dialog>
    )
}