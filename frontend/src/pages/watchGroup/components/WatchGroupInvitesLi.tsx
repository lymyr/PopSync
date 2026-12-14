import { Link } from "react-router";
import type { WatchGroup } from "../../../types/watchGroup/WatchGroup";
import styles from "./WatchGroupInvitesLi.module.css"
import { useState } from "react";
import type { LoadingErrorState } from "../../../types/LoadingErrorState";
import authFetch from "../../../features/auth/utils/authFetch";
import useContextUser from "../../../features/auth/hooks/useContextUser";

interface State extends LoadingErrorState {
    status: "pending" | "rejected" | "accepted"
}

interface Props {
    watchGroup: WatchGroup
}

export default function WatchGroupInvitesLi({watchGroup}: Props) {
    const {setUser} = useContextUser()
    const [state, setState] = useState<State>({
        status: "pending",
        loading: false,
        error: null
    })

    async function handleAccept() {
        setState({...state, loading: true, error: null})
        try {
            const res = await authFetch(`/v1/watchgroups/${watchGroup.id}/invite`, setUser, {method: "put"})
            if (!res.ok)
                throw new Error("Something went wrong")
            setState({loading: false, error: null, status: "accepted"})
        }
        catch(e) {
            if (e instanceof Error)
                setState({...state, loading: false, error: e.message})
            else
                setState({...state, loading: false, error: "Something went wrong"})
        }
    }

    async function handleReject() {
        setState({...state, loading: true, error: null})
        try {
            const res = await authFetch(`/v1/watchgroups/${watchGroup.id}/invite`, setUser, {method: "delete"})
            if (!res.ok)
                throw new Error("Something went wrong")
            setState({loading: false, error: null, status: "rejected"})
        }
        catch(e) {
            if (e instanceof Error)
                setState({...state, loading: false, error: e.message})
            else
                setState({...state, loading: false, error: "Something went wrong"})
        }
    }

    return (
        <li className={styles.container}>
            <Link to={`/watch-groups/${watchGroup.id}`}></Link>
            <div className={styles.list}>
                <p>{watchGroup.name}</p>
                <div className={styles.buttonContainer}>
                    {
                        state.status == "accepted" ?
                            <button disabled={true}>Accepted</button> :
                        state.status == "rejected" ?
                            <button disabled={true}>Rejected</button> :
                        <>
                            <button 
                                onClick={handleReject}
                                disabled={state.loading}
                            >
                                Reject
                            </button>
                            <button 
                                className="actionBtn"
                                onClick={handleAccept}
                                disabled={state.loading}
                            >
                                Accept
                            </button>
                        </>
                    }
                </div>
            </div>
            { state.error && <p className="error-text">{state.error}</p>}
        </li>
    )
}