import { useEffect, useState, type RefObject } from "react";
import styles from "./ConfirmPromoteMemberDialog.module.css"
import type { LoadingErrorState } from "../../../../../../types/LoadingErrorState";
import authFetch from "../../../../../../features/auth/utils/authFetch";
import Dialog from "../../../../../../components/Dialog";
import useContextWatchGroupDetails from "../../../../../../features/watchGroup/hooks/useContextWatchGroupDetails";
import useContextUser from "../../../../../../features/auth/hooks/useContextUser";
import useContextMembers from "../../../../../../features/watchGroup/hooks/useContextMembers";
import useContextMember from "../../../../../../features/watchGroup/hooks/useContextMember";

interface Props {
    ref: RefObject<HTMLDialogElement | null>;
    parentRef: RefObject<HTMLDialogElement | null>;
}
export default function ConfirmPromoteMemberDialog({ref, parentRef} : Props) {
    const {watchGroup} = useContextWatchGroupDetails()
    const {members, setMembers} = useContextMembers()
    const {member} = useContextMember()
    const {setUser} = useContextUser()

    const [checked, setChecked] = useState(false)
    const [state, setState] = useState<LoadingErrorState>({
        loading: false,
        error: null
    })

    useEffect(() => {
        function onClose() { 
            setState({loading: false, error: null})
            setChecked(false) 
        }
        const r = ref.current
        r?.addEventListener("close", onClose)
        return () =>{ r?.removeEventListener("close", onClose) }
    }, [ref])

    async function handleSubmit() {
        setState({loading: true, error: null})
        try {
            const res = await authFetch(`/v1/watchgroups/${watchGroup.id}/users/${member?.id}`, setUser, {method: "put"})
            if (!res.ok)
                throw new Error("Something went wrong")
            setMembers(members.map((m) => {
                if (m.id == member?.id)
                    return {
                        ...m,
                        isAdmin: true
                    }
                return m
            }))
            ref.current?.close()
            parentRef.current?.close()
            setState({loading: false, error: null})
        }
        catch(e) {
            if (e instanceof Error)
                setState({loading: false, error: e.message})
            else
                setState({loading: false, error: "Something went wrong"})
        }
    }

    return (
        <Dialog headerText="Confirm Promotion" ref={ref} disableClose={state.loading}>
            <div className={styles.container}>
                <div>
                    <p>As an Admin, the promoted user will be able to:</p>
                    <ul>
                        <li>Edit the Watch Group's name and watchlist</li>
                        <li>Remove or promote non-admin members</li>
                    </ul>
                </div>
                <div className={styles.inputLabel}>
                    <input
                        type="checkbox"
                        id="confirmPromote"
                        onChange={() => setChecked(!checked)}
                        checked={checked}
                        disabled={state.loading}
                    />
                    <label htmlFor="confirmPromote">I understand</label>
                </div>
                {
                    state.error &&
                        <p className="error-text">{state.error}</p>
                }
                <div className={styles.buttonContainer}>
                    <button 
                        disabled={state.loading}
                        onClick={() => ref.current?.close()}
                    >
                        Cancel
                    </button>
                    <button
                        className="actionBtn"
                        disabled={!checked || state.loading}
                        onClick={handleSubmit}
                    >
                        Promote Member
                    </button>
                </div>
            </div>
        </Dialog>
    )
}