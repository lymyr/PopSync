import { useContext, useEffect, useState } from "react";
import authFetch from "../../../features/auth/utils/authFetch";
import removeNullType from "../../../features/auth/utils/removeNullType";
import UserContext from "../../../features/auth/contexts/UserContext";
import HeaderSection from "../../../components/HeaderSection";
import SectionText from "../../../components/SectionText";
import ConnectionCard from "./ConnectionCard";
import type { Connection } from "../../../types/connection/Connection";
import type { ResConnection } from "../../../types/connection/ResConnection";

interface ConState {
    loading: boolean;
    error: null | string;
}

export default function ConnectionRequests() {
    const [connections, setConnections] = useState<Connection[]>([])
    const [conState, setConState] = useState<ConState>({
        loading: false,
        error: null
    })
    const {setUser} = removeNullType(useContext(UserContext))

    useEffect(() => {
        const controller = new AbortController();

        (async () => {
            try {
                setConState({loading: true, error: null})
                const res = await authFetch("/v1/connections/pending", setUser)
                if (res.ok) {
                    const json = await res.json() as {data: ResConnection[]}
                    setConnections([...connections, ...json.data.map(c => {
                        return {
                            ...c,
                            dateAdded: new Date(c.dateAdded),
                            dateUpdated: new Date(c.dateUpdated)
                        }
                    })])
                }
                else {
                    throw new Error("something went wrong")
                }
                setConState({loading: false, error: null})
            }
            catch(e) {
                if (e instanceof Error && e.name != "AbortError")
                    setConState({loading: false, error: e.message})
                else if (!(e instanceof Error))
                    setConState({loading: false, error: "something went wrong"})
            }
        })();
        

        return () => controller.abort()

    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    return (
        <HeaderSection title="Connection Requests">
            {
                conState.error ?
                    <SectionText text={conState.error}/> :
                conState.loading ?
                    <SectionText text="Loading..." /> :
                connections.length > 0 ?
                <ul className="list-reset">
                    {
                        connections.map(c => 
                            <li key={`${c.sender.id}-${c.receiver.id}`}>
                                <ConnectionCard 
                                    userDetails={c.sender}
                                    status={c.status}
                                    date={c.dateAdded}
                                />
                            </li>
                        )
                    }
                </ul> :
                <SectionText text="No connection request found."/>
                
            }
        </HeaderSection>
    )
}