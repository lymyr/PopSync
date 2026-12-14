import { useRef } from "react"
import Dialog from "../../../../components/Dialog"
import styles from "./EditMemberDialog.module.css"
import useContextMember from "../../../../features/watchGroup/hooks/useContextMember"
import ConfirmRemoveMemberDialog from "./editMemberSubComponents/confirmationDialogs/ConfirmRemoveMemberDialog"
import ConfirmPromoteMemberDialog from "./editMemberSubComponents/confirmationDialogs/ConfirmPromoteMemberDialog"

interface Props { ref: React.RefObject<HTMLDialogElement | null> }


export default function EditMemberDialog({ref} : Props) {
    const {member} = useContextMember()
    const removeRef = useRef<HTMLDialogElement>(null)
    const promoteRef = useRef<HTMLDialogElement>(null)

    return (
        <>
            <Dialog headerText="Edit Member" ref={ref}>
                <div className={styles.container}>
                    <div className={styles.profileContainer}>
                        <img
                            alt="profile picture"
                            className="profile"
                            src={member?.pfpPath}
                        />
                        <h3>{member?.username}</h3>
                    </div>
                    <div className={styles.buttonContainer}>
                        <button onClick={() => removeRef.current?.showModal()}>Remove from Group</button>
                        <button onClick={() => promoteRef.current?.showModal()}>Promote to Admin</button>
                    </div>
                </div>
            </Dialog>
            <ConfirmRemoveMemberDialog ref={removeRef} parentRef={ref}/>
            <ConfirmPromoteMemberDialog ref={promoteRef} parentRef={ref}/>
        </>
        
    )
}