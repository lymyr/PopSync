import { useEffect, useRef, useState } from "react";
import HeaderSection from "../../components/HeaderSection";
import { useParams } from "react-router";
import useContextUser from "../../features/auth/hooks/useContextUser";
import authFetch from "../../features/auth/utils/authFetch";
import type { LoadingErrorState } from "../../types/LoadingErrorState";
import SectionText from "../../components/SectionText";
import WatchGroupSettingsDialog from "./components/WatchGroupSettingsDialog";
import WatchGroupAddMediaDialog from "./components/WatchGroupAddMediaDialog";
import WatchGroupMediaList from "./components/WatchGroupMediaList";
import type { WatchGroupMovie, WatchGroupSeries } from "../../types/watchGroup/WatchGroupMedia";

interface ValidationErrors {
    validationErrors?: {id: {msg: string }}
}

export interface WatchGroupDetailsType {
    id: number;
    name: string;
    isAdmin: boolean;
}

export default function WatchGroupDetails() {
    const params = useParams()
    if (params.id === undefined)
        throw new Error("/watch-groups/:id | id is not specified")
    const {setUser} = useContextUser()
    const [state, setState] = useState<LoadingErrorState>({
        loading: false,
        error: null
    })
    const [wg, setWg] = useState<WatchGroupDetailsType | null>(null)
    const [wgMedia, setWgMedia] = useState<(WatchGroupMovie | WatchGroupSeries)[]>([])
    const settingsRef = useRef<HTMLDialogElement | null>(null)
    const [hasClickedSettings, setHasClickedSettings] = useState(false) // because there is no "show" eventListener :(
    const editRef = useRef<HTMLDialogElement>(null)

    useEffect(() => {
        const controller = new AbortController();

        (async () => {
            try {
                setState({loading: true, error: null})
                const res = await authFetch(`/v1/watchgroups/${params.id}`, setUser, {signal: controller.signal})
                if (!res.ok) {
                    if (res.headers.get("content-type")?.includes("application/json")) {
                        const json = await res.json() as ValidationErrors
                        if (json.validationErrors)
                            throw new Error(json.validationErrors.id.msg)
                    }
                    throw new Error("something went wrong")
                }
                    
                const json = await res.json() as {data: WatchGroupDetailsType}
                if (json.data == null)
                    throw new Error("Watch Group not found")
                setWg(json.data)
                setState({loading: false, error: null})
            }
            catch(e) {
                if (e instanceof Error && e.name != "AbortError")
                    setState({loading: false, error: e.message})
                else if (!(e instanceof Error))
                    setState({loading: false, error: "Something went wrong"})
            }
        })();

        return () => controller.abort();

    }, [params.id, setUser])

    return (
        // todo: update to not use HeaderSection so it would be possible to put buttons beside headerText
        <HeaderSection title={wg === null ? "Watch Group" : wg.name}>
            {
                state.error ?
                    <SectionText text={state.error} /> :
                    <div> 
                        { wg?.isAdmin && 
                            <>
                            <button className="actionBtn" onClick={() => editRef.current?.showModal()}>Add Media</button>
                            <WatchGroupAddMediaDialog 
                                ref={editRef}
                                wgMedia={wgMedia}
                                setWgMedia={setWgMedia}
                            />
                            </>
                        }
                        <button onClick={() => {
                            setHasClickedSettings(true)
                            settingsRef.current?.showModal()
                        }}>
                            Settings
                        </button>
                        <WatchGroupSettingsDialog ref={settingsRef} hasClicked={hasClickedSettings} watchGroup={wg} setWatchGroup={setWg}/>
                    </div>
            }

            {/* loads always so it fetches media-list immediately instead of waiting for wg var to be not null */}
            <WatchGroupMediaList wgMedia={wgMedia} setWgMedia={setWgMedia}/>

        </HeaderSection>
        
    )
}