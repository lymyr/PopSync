import styles from "./WatchGroupInvites.module.css"
import { useEffect, useState } from "react";
import type { LoadingErrorState } from "../../../types/LoadingErrorState";
import useContextUser from "../../../features/auth/hooks/useContextUser";
import SectionText from "../../../components/SectionText";
import authFetch from "../../../features/auth/utils/authFetch";
import type { WatchGroup } from "../../../types/watchGroup/WatchGroup";
import WatchGroupInvitesLi from "./WatchGroupInvitesLi";

interface State extends LoadingErrorState {
    lastId: number | null;
    showMoreBtn: boolean;
}

export default function WatchGroupInvites() {
    const [watchGroupInvites, setWatchGroupInvites] = useState<WatchGroup[]>([])
    const {setUser} = useContextUser()
    const [state, setState] = useState<State>({
        loading: false,
        error: null,
        lastId: null,
        showMoreBtn: true
    })

    async function handleFetch(clear=false, signal?: AbortSignal) {
         try {
            setState({...state, error: null, loading: true})
            const intialParams = new URLSearchParams({type: "pending"})
            const searchParams = state.lastId !== null ?  intialParams.append("lastId", state.lastId.toString()) : intialParams
            const res = await authFetch(
                `/v1/watchgroups${searchParams == null ? "" : `?${searchParams.toString()}`}`, 
                setUser, {signal}
            )
            if (!res.ok)
                throw new Error("Something went wrong")

            const json = await res.json() as {data: WatchGroup[]}
            setWatchGroupInvites(clear ? json.data : [...watchGroupInvites, ...json.data])
            const lastId = json.data.at(-1)?.id
            setState({
                error: null, 
                loading: false, 
                // sync json.data.length == 15 with take amount
                showMoreBtn: json.data.length == 15, 
                lastId: lastId !== undefined ? lastId : null
            })
        }
        catch(e) {
            if (e instanceof Error && e.name != "AbortError") 
                setState({ ...state, loading: false, error: e.message })
            else if (!(e instanceof Error)) 
                setState({ ...state, loading: false, error: "Something went wrong" })
        }
    }

    useEffect(() => {
        const controller = new AbortController();
        
        // eslint-disable-next-line react-hooks/set-state-in-effect
        handleFetch(true, controller.signal)

        return () => controller.abort()

    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [setUser, setWatchGroupInvites])

    return (
        <>
            <ul className={`list-reset ${styles.container}`}>
                { 
                    watchGroupInvites.length > 0 ?
                        watchGroupInvites.map(wg => 
                            <WatchGroupInvitesLi watchGroup={wg}/>
                        ) :
                    !state.loading && state.error == null &&
                        <li className="info-text">
                            No pending Watch Group invites.
                        </li> 
                }
            </ul>
            {
                state.loading ?
                    <SectionText text="Loading..."/> :
                state.error ?
                    <SectionText text={state.error}/> :
                state.showMoreBtn &&
                    <button 
                        className={styles.loadMoreBtn}
                        onClick={() => handleFetch()}
                    >
                        Load More
                    </button>
            }
        </>
    )
}