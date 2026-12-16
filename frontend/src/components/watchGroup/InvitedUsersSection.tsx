import useContextSelectedUsers from "../../features/watchGroup/hooks/useContextSelectedUsers"
import styles from "./InvitedUsersSection.module.css"
import type { MouseEventHandler } from "react";

interface Props {
    disableButtons: boolean
    inviteBtnOnClick: MouseEventHandler<HTMLButtonElement>
}

export default function InvitedUsersSection({disableButtons, inviteBtnOnClick}: Props) {
    const {selectedUsers, setSelectedUsers} = useContextSelectedUsers();

    return (
        <section className={styles.container}>
            <div className={styles.headingBtnContainer}>
                <h3>Members</h3>
                <button
                    type="button"
                    disabled={disableButtons}
                    onClick={inviteBtnOnClick}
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