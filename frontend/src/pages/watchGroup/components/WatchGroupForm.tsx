import { useContext, useState } from "react"
import styles from "./WatchGroupForm.module.css"
import type { User } from "../../../features/auth/contexts/UserContext"
import { Outlet, useNavigate } from "react-router"
import handleCreateWatchGroup from "../../../features/watchGroup/handlers/handleCreateWatchGroup"
import removeNullType from "../../../features/generic/utils/removeNullType"
import UserContext from "../../../features/auth/contexts/UserContext"
import useContextWatchGroupList from "../../../features/watchGroup/hooks/useContextWatchGroupList"
import type { LoadingErrorState } from "../../../types/LoadingErrorState"

export default function WatchGroupForm() {
    const [selectedUsers, setSelectedUsers] = useState<Omit<User, "description">[]>([])
    const [groupName, setGroupName]= useState("")
    const [state, setState] = useState<LoadingErrorState>({
        loading: false,
        error: null
    })
    const {setUser} = removeNullType(useContext(UserContext))
    const nav = useNavigate()
    const {watchGroups, setWatchGroups} = useContextWatchGroupList()

    function resetForm() {
        setGroupName("")
        setSelectedUsers([])
    }

    return (
        <>
            <Outlet context={{selectedUsers, setSelectedUsers}}/>
            <form 
                className={styles.container}
                onSubmit={async (e) => {
                    e.preventDefault()
                    setState({error: null, loading: true})
                    const res = await handleCreateWatchGroup(selectedUsers, setUser, groupName)
                    if (res !== undefined && "id" in res) {
                        setWatchGroups([res, ...watchGroups])
                        resetForm()
                    }
                    setState({error: null, loading: false})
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
                
                <section className={styles.selectedUsersSection}>
                    <div className={styles.headingBtnContainer}>
                        <h3>Members</h3>
                        <button
                            type="button"
                            disabled={state.loading}
                            onClick={() => nav("/watch-group/create")}
                        >
                            Invite Users
                        </button>
                    </div>
                    {
                        selectedUsers.length === 0 ?
                        <p className="info-text">You haven't invited a user yet...</p> :
                        <ul 
                            aria-label="invited users"
                            className={`list-reset ${styles.selectedUsersListContainer}`}
                        >
                            {

                                selectedUsers.map(u => 
                                    <li 
                                        key={u.id}
                                        className={styles.selectedUserContainer}
                                    >
                                        <div className={styles.profileBtnContainer}>
                                            <img
                                                alt="Profile Picture"
                                                src={u.pfpPath}
                                                className="profile"
                                            />
                                            <button
                                                className={`negativeActionBtn ${styles.removeBtn}`}
                                                aria-label="remove user"
                                                disabled={state.loading}
                                                onClick={() => setSelectedUsers(selectedUsers.filter(selectedUser => selectedUser.id != u.id))}
                                            >
                                                X
                                            </button>
                                        </div>
                                        <p>{u.username}</p>
                                    </li>
                                )
                            }
                        </ul>
                    }
                </section>
                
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
        </>
    )
}