import { useState, type RefObject } from "react"
import Dialog from "../../../components/Dialog"
import type { LoadingErrorState } from "../../../types/LoadingErrorState"
import authFetch from "../../../features/auth/utils/authFetch"
import useContextMember from "../../../features/watchGroup/hooks/useContextMember"
import useContextMembers from "../../../features/watchGroup/hooks/useContextMembers"
import useContextUser from "../../../features/auth/hooks/useContextUser"
import styles from "./WatchGroupUninviteDialog.module.css"
import { useParams } from "react-router"

interface Props {
    ref: RefObject<HTMLDialogElement | null>
}

export default function WatchGroupUninviteDialog({ref}: Props) {
    const params = useParams<"id">()
    if (params.id === undefined)
        throw new Error("Watch Group id param is undefined")

    const {member} = useContextMember()
    const {members, setMembers} = useContextMembers()
    const {setUser} = useContextUser()

    const [state, setState] = useState<LoadingErrorState>({
        loading: false,
        error: null
    })

    async function handleRemove() {
        setState({loading: true, error: null})
        try {
            const res = await authFetch(`/v1/watchgroups/${params.id}/users/${member?.id}`, setUser, {method: "delete"})
            if (!res.ok)
                throw new Error("Something went wrong")
            setMembers(members.filter(m => m.id != member?.id))
            setState({loading: false, error: null})
            ref.current?.close()
        }
        catch(e) {
            if (e instanceof Error)
                setState({loading: false, error: null})
            else
                setState({loading: false, error: "Something went wrong"})
        }
    }

    return (
        <Dialog ref={ref} headerText="Uninvite User?" disableClose={state.loading}>
            <div className={styles.container}>
                <p>This will cancel the invite for <strong>{member?.username}</strong>.</p>
                {state.error && <p className="error-text">{state.error}</p>}
                <div className={styles.buttonContainer}>
                    <button disabled={state.loading}>
                        Cancel
                    </button>
                    <button
                        className="negativeActionBtn"
                        disabled={state.loading}
                        onClick={handleRemove}
                    >
                        Confirm
                    </button>
                </div>
            </div>
        </Dialog>
    )
}