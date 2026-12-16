import { useEffect, useState } from "react"
import Dialog from "../../../../components/Dialog"
import type { WatchGroupDetailsType } from "../../WatchGroupDetails"
import type { LoadingErrorState } from "../../../../types/LoadingErrorState"
import authFetch from "../../../../features/auth/utils/authFetch"
import useContextUser from "../../../../features/auth/hooks/useContextUser"
import { useParams } from "react-router"
import type { ValidationError } from "../../../../types/ValidationError"
import type { WatchGroup } from "../../../../types/watchGroup/WatchGroup"
import styles from "./UpdateGroupNameDialog.module.css"

interface Props {
    ref: React.RefObject<HTMLDialogElement | null>
    watchGroup: WatchGroupDetailsType
    setWatchGroup: React.Dispatch<React.SetStateAction<WatchGroupDetailsType | null>>
}

interface State extends LoadingErrorState {
    saved: boolean
}

export default function UpdateGroupNameDialog({ref, watchGroup, setWatchGroup} : Props) {
    const {setUser} = useContextUser()
    const params = useParams()
    const [state, setState] = useState<State>({loading: false, error: null, saved: false})
    const [groupName, setGroupName] = useState(watchGroup.name)

    useEffect(() => {
        function reset() { 
            setState({loading: false, error: null, saved: false})
            setGroupName(watchGroup.name) 
        }
        const thisDialog = ref.current
        thisDialog?.addEventListener("close", reset)
        return () => thisDialog?.removeEventListener("close", reset)
    }, [ref, watchGroup.name])

    async function handleUpdateName() {
        setState({loading: true, error: null, saved: false})
        try {
            const res = await authFetch(`/v1/watchgroups/${params.id}`, setUser, {method: "put"}, JSON.stringify({name: groupName}))
            if (!res.ok) {
                if (res.headers.get("content-type")?.includes("application/json")) {
                    const json = await res.json() as ValidationError
                    if (json.validationErrors?.name)
                        throw new Error(json.validationErrors.name.msg)
                }
                throw new Error("Something went wrong")
            }
            const json = await res.json() as {data: WatchGroup}
            setWatchGroup({...watchGroup, name: json.data.name})
            setState({loading: false, error: null, saved: true})
        }
        catch(e) {
            if (e instanceof Error) 
                setState({loading: false, error: e.message, saved: false})
            else
                setState({loading: false, error: "Something went wrong", saved: false})
        }
    }

    return (
        <Dialog ref={ref} headerText="Update Group Name" disableClose={state.loading}>
            <form
                onSubmit={(e) => {
                    e.preventDefault()
                    handleUpdateName()
                }}
                className={styles.container}
            >
                <div className={styles.inputLabel}>
                    <label htmlFor="group-name">Group Name</label>
                    <input 
                        id="group-name" 
                        value={groupName}
                        onChange={(e) => setGroupName(e.target.value)}
                        disabled={state.loading}
                    />
                    {state.error && <p className="error-text">{state.error}</p>}
                    {state.saved && <p>Saved</p>}
                </div>
                <div className={styles.btnContainer}>
                    <button disabled={state.loading} type="button" onClick={() => ref.current?.close()}>Cancel</button>
                    <button disabled={state.loading || groupName === watchGroup?.name} className="actionBtn">Save</button>
                </div>
            </form>
        </Dialog>
    )
}