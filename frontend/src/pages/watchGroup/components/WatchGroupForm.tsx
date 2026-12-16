import { useContext, useState } from "react"
import styles from "./WatchGroupForm.module.css"
import type { User } from "../../../features/auth/contexts/UserContext"
import { Outlet, useNavigate } from "react-router"
import handleCreateOrInviteWatchGroup from "../../../features/watchGroup/handlers/handleCreateOrInviteWatchGroup"
import removeNullType from "../../../features/generic/utils/removeNullType"
import UserContext from "../../../features/auth/contexts/UserContext"
import useContextWatchGroupList from "../../../features/watchGroup/hooks/useContextWatchGroupList"
import type { LoadingErrorState } from "../../../types/LoadingErrorState"
import SelectedUsersContext from "../../../features/watchGroup/contexts/SelectedUsersContext"
import InvitedUsersSection from "../../../components/watchGroup/InvitedUsersSection"

export default function WatchGroupForm() {
    const [selectedUsers, setSelectedUsers] = useState<Omit<User, "description">[]>([])
    const [groupName, setGroupName]= useState("")
    const [state, setState] = useState<LoadingErrorState>({
        loading: false,
        error: null
    })
    const {setUser} = removeNullType(useContext(UserContext))
    const {watchGroups, setWatchGroups} = useContextWatchGroupList()
    const nav = useNavigate()

    function resetForm() {
        setGroupName("")
        setSelectedUsers([])
    }

    return (
        <SelectedUsersContext value={{selectedUsers, setSelectedUsers}}>
            <Outlet />
            <form 
                className={styles.container}
                onSubmit={async (e) => {
                    e.preventDefault()
                    setState({error: null, loading: true})
                    const res = await handleCreateOrInviteWatchGroup(selectedUsers, setUser, {type: "create", groupName})
                    if ("count" in res) // returns count only if type = invite which never happens here
                        return
                    else if (res !== undefined && "id" in res) {
                        setWatchGroups([res, ...watchGroups])
                        resetForm()
                        setState({error: null, loading: false})
                        return
                    }
                    else if (typeof res.error == "string")
                        setState({loading: false, error: res.error})
                    else if ("name" in res.error && res.error.name)
                        setState({loading: false, error: res.error.name.msg})
                    else if ("members" in res.error && res.error.members)
                        setState({loading: false, error: res.error.members.msg})
                    else
                        setState({loading: false, error: "Something went wrong"})
                }}
            >
                <div className={styles.inputLabel}>
                    <label htmlFor="groupName">Group Name</label>
                    <input 
                        id="groupName" 
                        disabled={state.loading}
                        onChange={(e) => setGroupName(e.target.value)}
                        value={groupName}
                    />
                </div>

                <InvitedUsersSection 
                    disableButtons={state.loading} 
                    inviteBtnOnClick={() => nav("/watch-groups/invite")}
                />
                
                { state.error && <p className="error-text">{state.error}</p> }
                
                <button 
                    className="actionBtn" 
                    disabled={
                        state.loading ||
                        (selectedUsers.length === 0 && groupName === "")
                    }
                >
                    Create Group
                </button>
            </form>
        </SelectedUsersContext>
    )
}