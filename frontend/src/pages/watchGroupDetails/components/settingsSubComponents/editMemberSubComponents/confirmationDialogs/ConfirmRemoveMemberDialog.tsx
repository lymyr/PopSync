import { useEffect, useState, type RefObject } from "react";
import styles from "./ConfirmRemoveMemberDialog.module.css"
import type { LoadingErrorState } from "../../../../../../types/LoadingErrorState";
import Dialog from "../../../../../../components/Dialog";
import useContextWatchGroupDetails from "../../../../../../features/watchGroup/hooks/useContextWatchGroupDetails";
import useContextUser from "../../../../../../features/auth/hooks/useContextUser";
import useContextMembers from "../../../../../../features/watchGroup/hooks/useContextMembers";
import useContextMember from "../../../../../../features/watchGroup/hooks/useContextMember";
import handleRemoveMember from "../../../../../../features/watchGroup/handlers/handleRemoveMember";

interface Props {
    ref: RefObject<HTMLDialogElement | null>;
    parentRef: RefObject<HTMLDialogElement | null>;
}
export default function ConfirmRemoveMemberDialog({ref, parentRef} : Props) {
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
            if (member == null)
                throw new Error("Member is undefined")
            const res = await handleRemoveMember(watchGroup.id, member.id, setUser)
            if ("error" in res)
                throw new Error(res.error)
            setMembers(members.filter((m) => m.id != member?.id))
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
        <Dialog headerText="Confirm Remove Member" ref={ref} disableClose={state.loading}>
            <div className={styles.container}>
                <div className={styles.inputLabel}>
                    <input
                        type="checkbox"
                        id="confirmRemove"
                        onChange={() => setChecked(!checked)}
                        checked={checked}
                        disabled={state.loading}
                    />
                    <label htmlFor="confirmRemove">
                        This will remove the user from your Watch Group. Kicking them out
                        means that they will no longer be able to see the members of this group,
                        the watch list of this group, and ratings of its current members
                    </label>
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
                        className="negativeActionBtn"
                        disabled={!checked || state.loading}
                        onClick={handleSubmit}
                    >
                        Remove Member
                    </button>
                </div>
            </div>
        </Dialog>
    )
}