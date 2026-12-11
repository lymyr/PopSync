import { useNavigate } from "react-router";
import useContextSelectedUsers from "../../features/watchGroup/hooks/useContextSelectedUsers"
import styles from "./InvitedUsersSection.module.css"
interface Props {
    disableButtons: boolean
    dialogNavLink: string
}

export default function InvitedUsersSection({disableButtons, dialogNavLink}: Props) {
    const {selectedUsers, setSelectedUsers} = useContextSelectedUsers();
    const nav = useNavigate()

    return (
        <section className={styles.container}>
            <div className={styles.headingBtnContainer}>
                <h3>Members</h3>
                <button
                    type="button"
                    disabled={disableButtons}
                    onClick={() => nav(dialogNavLink)}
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
                                        disabled={disableButtons}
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
    )
}