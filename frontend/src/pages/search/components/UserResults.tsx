import { useContext, useEffect } from "react"
import type { SearchState } from "../SearchResults"
import removeNullType from "../../../features/generic/utils/removeNullType"
import UserContext from "../../../features/auth/contexts/UserContext"
import { Link } from "react-router"
import styles from "./UserResults.module.css"
import SectionText from "../../../components/SectionText"
import fetchSearchUser from "../../../features/search/utils/fetchSearchUser"

export interface UserSearchResult {
    type: "user";
    id: number;
    username: string;
    pfpPath: string;
}

type Props = {
    searchState: SearchState
    setSearchState: React.Dispatch<React.SetStateAction<SearchState>>
    searchQ: string;
    loading: boolean;
    setLoading: React.Dispatch<React.SetStateAction<boolean>>
    error: string | null;
    setError: React.Dispatch<React.SetStateAction<string | null>>
}

export default function UserResults({
    searchState, 
    setSearchState,
    searchQ,
    loading,
    setLoading,
    error,
    setError
}: Props) {
    const {setUser} = removeNullType(useContext(UserContext))

    useEffect(() => {
        const controller = new AbortController();

        (async () => {
            try {
                setLoading(true)
                setError(null)
                const searchParams = new URLSearchParams([
                    ["username", searchQ]
                ])
                if (searchState.lastUserId !== null)
                    searchParams.append("lastId", searchState.lastUserId.toString())
                const res = await fetchSearchUser(searchParams, setUser, {signal: controller.signal})
                if (res !== undefined) {
                    setSearchState({
                        ...searchState,
                        canFetch: res.canFetch,
                        results: [
                            ...searchState.lastUserId !== null ? searchState.results : [], 
                            ...res.data.map(u => {return {...u, type: "user"}})
                        ] as UserSearchResult[]
                    })
                }
                else 
                    throw new Error("something went wrong")
                setLoading(false)
            }
            catch(e) {
                if (e instanceof Error && e.name != "AbortError")
                    setError(e.message)
                else if (!(e instanceof Error))
                    setError("something went wrong")
            }
        })();

        return () => controller.abort()

 
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchQ, searchState.lastUserId])

    return (
        <>
        {
            !loading && !error && searchState.results.length < 1 ?
                <SectionText text={`No result found for ${searchQ}`} /> :
                <ul className={styles.container}>
                    {
                        searchState.results.map(u => {
                            if (u.type == "user")
                                return (
                                    <li key={u.id}>
                                        <Link to={`/profile/${u.id}`}>
                                            <div className={styles.profile}>
                                                <img 
                                                    className="profile"
                                                    src={u.pfpPath ? u.pfpPath : undefined}
                                                    alt="profile picture"
                                                />
                                                <p>{u.username}</p>
                                            </div>
                                        </Link>
                                    </li>
                                )
                        })
                    }
                </ul>
        }
        </>
    )
}