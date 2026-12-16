import { useEffect, useState } from "react";
import Dialog from "../../../../components/Dialog";
import InvitedUsersSection from "../../../../components/watchGroup/InvitedUsersSection";
import SelectedUsersContext from "../../../../features/watchGroup/contexts/SelectedUsersContext";
import { useParams } from "react-router";
import type { User } from "../../../../features/auth/contexts/UserContext";
import styles from "./WatchGroupInviteDialog.module.css"
import type { LoadingErrorState } from "../../../../types/LoadingErrorState";
import useContextUser from "../../../../features/auth/hooks/useContextUser";
import handleCreateOrInviteWatchGroup from "../../../../features/watchGroup/handlers/handleCreateOrInviteWatchGroup";
import useContextMembers from "../../../../features/watchGroup/hooks/useContextMembers";
import UrlSearchParamsContext from "../../../../features/generic/contexts/UrlSearchParamsContext";
import InviteUsersDialog from "../../../../components/watchGroup/InviteUsersDialog";

interface Props {
    ref: React.RefObject<HTMLDialogElement | null>
}

export default function WatchGroupInviteDialog({ref} : Props) {
    const {setUser} = useContextUser()
    const params = useParams()
    if (params.id === undefined)
        throw new Error("params.id is undefined")
    const {members, setMembers} = useContextMembers()
    const [selectedUsers, setSelectedUsers] = useState<Omit<User, "description">[]>([])
    const [state, setState] = useState<LoadingErrorState>({
        loading: false,
        error: null
    })
    const [inviteDialogIsOpen, setInviteDialogIsOpen] = useState(false)
    
    useEffect(() => {
        function onClose() {
            setSelectedUsers([])
        }
        const r = ref.current
        r?.addEventListener("close", onClose)
        return () => r?.removeEventListener("close", onClose)
    }, [ref])

    async function handleInvite() {
        setState({loading: true, error: null})
        if (params.id === undefined)
            throw new Error("params.id is undefined")
        try {
            const res = await handleCreateOrInviteWatchGroup(selectedUsers, setUser, {type: "invite", watchGroupId: params.id})
            if ("id" in res) // returns count only if type = create which never happens here
                return
            else if (res !== undefined && "count" in res) {
                setMembers([
                    ...selectedUsers.map(u => {
                        return {
                            ...u,
                            isAdmin: false,
                            accepted: false
                        }
                    }),
                    ...members
                ]);
                setSelectedUsers([])
                setState({error: null, loading: false})
                return
            }
            else if (typeof res.error == "string")
                setState({loading: false, error: res.error})
            else if ("members" in res.error && res.error.members)
                setState({loading: false, error: res.error.members.msg})
            else
                throw new Error("something went wrong")
        }
        catch(e) {
            if (e instanceof Error)
                return setState({loading: false, error: e.message})
            setState({loading: false, error: "Something went wrong"})
        }
    }
    
    return (
        <SelectedUsersContext value={{selectedUsers, setSelectedUsers}}>
            <UrlSearchParamsContext value={new URLSearchParams({watchGroupFilter: params.id.toString()})}>
                <InviteUsersDialog openState={{open: inviteDialogIsOpen, setOpen: setInviteDialogIsOpen}}/>
            </UrlSearchParamsContext>

            <Dialog headerText="Send Invites" ref={ref} disableClose={state.loading}>
                <form 
                    className={styles.container}
                    onSubmit={(e) => {
                        e.preventDefault()
                        handleInvite()
                    }}
                >
                    <InvitedUsersSection disableButtons={state.loading} inviteBtnOnClick={() => setInviteDialogIsOpen(true)}/>
                    {state.error && <p className="error-text">{state.error}</p>}
                    <button 
                        className="actionBtn"
                        disabled={state.loading || selectedUsers.length == 0}
                    >
                        Invite Members
                    </button>
                </form>
            </Dialog>
        </SelectedUsersContext>
    )
}