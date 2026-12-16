import { useEffect, useRef, useState } from "react";
import Dialog from "../../../components/Dialog";
import styles from "./WatchGroupSettingsDialog.module.css"
import type { LoadingErrorState } from "../../../types/LoadingErrorState";
import authFetch from "../../../features/auth/utils/authFetch";
import useContextUser from "../../../features/auth/hooks/useContextUser";
import { Link, useNavigate, useParams } from "react-router";
import EditMemberDialog from "./settingsSubComponents/EditMemberDialog";
import MemberContext from "../../../features/watchGroup/contexts/MemberContext";
import MembersContext from "../../../features/watchGroup/contexts/MembersContext";
import WatchGroupInviteDialog from "./settingsSubComponents/WatchGroupInviteDialog";
import type { Member } from "../../../types/watchGroup/Member";
import WatchGroupUninviteDialog from "./settingsSubComponents/WatchGroupUninviteDialog";
import type { WatchGroupDetailsType } from "../WatchGroupDetails";
import ConfirmationDialog from "../../../components/ConfirmationDialog";
import UpdateGroupNameDialog from "./settingsSubComponents/UpdateGroupNameDialog";

interface Response {
    data: Member[]
}

interface Props {
    hasClicked: boolean;
    ref: React.RefObject<HTMLDialogElement | null>
    watchGroup: WatchGroupDetailsType | null
    setWatchGroup: React.Dispatch<React.SetStateAction<WatchGroupDetailsType | null>>
}

// NOTE: will not make this compatible with previous page for now since
// useContextWatchGroupDetails() will throw an error
// todo: add close functionality if previous page button was pressed 
export default function WatchGroupSettingsDialog({ref, hasClicked, watchGroup, setWatchGroup}: Props) {
    const {user, setUser} = useContextUser()
    const [state, setState] = useState<LoadingErrorState>({
        loading: false,
        error: null
    })
    const nav = useNavigate()
    const params = useParams()
    const [members, setMembers] = useState<Response["data"]>([])
    const [pickedUser, setPickedUser] = useState<Member | null>(null)
    const editRef = useRef<HTMLDialogElement | null>(null)
    const inviteRef = useRef<HTMLDialogElement | null>(null)
    const uninviteRef = useRef<HTMLDialogElement | null>(null)
    const updateNameRef = useRef<HTMLDialogElement | null>(null)
    const confirmLeaveRef = useRef<HTMLDialogElement | null>(null)
    const [confirmLeaveState, setConfirmLeaveState] = useState<LoadingErrorState>({
        loading: false,
        error: null
    })

    useEffect(() => {
        const controller = new AbortController();
        // only fetches members if settings is opened
        if (hasClicked) {
            (async () => {
                try {
                    setState({loading: true, error: null});
                    const res = await authFetch(`/v1/watchgroups/${params.id}/users`, setUser)
                    if (!res.ok)
                        throw new Error("Something went wrong")
                    const json = await res.json() as Response
                    setMembers(json.data.sort((a) => user?.id === a.id ? -1 : 1))
                    setState({loading: false, error: null})
                }
                catch(e) {
                    if (e instanceof Error && e.name != "AbortError")
                        setState({loading: false, error: e.message})
                    else if (!(e instanceof Error))
                        setState({loading: false, error: "Something went wrong"})
                }
            })();
        }
        return () => controller.abort()
    }, [setUser, user?.id, hasClicked, params.id])

    async function handleLeaveGroup() {
        setConfirmLeaveState({loading: true, error: null})
        try {
            const res = await authFetch(`/v1/watchgroups/${params.id}`, setUser, {method: "delete"})
            if (!res.ok)
                throw new Error("Something went wrong") 
            setConfirmLeaveState({loading: false, error: null})
            nav("/watch-groups")
        }
        catch(e) {
            if (e instanceof Error) {
                setConfirmLeaveState({loading: false, error: e.message})
            }
            else
                setConfirmLeaveState({loading: false, error: "Something went wrong"})
        }
        
    }

    return (
        <>
        <MembersContext value={{members, setMembers}}>
            <MemberContext value={{member: pickedUser, setMember: setPickedUser}}>
                <WatchGroupUninviteDialog ref={uninviteRef}/>
                <EditMemberDialog ref={editRef}/>
            </MemberContext>
            
            <WatchGroupInviteDialog ref={inviteRef}/>
        </MembersContext>

        <ConfirmationDialog 
            text={"Are you sure you want to leave this watch group?"} 
            onConfirm={handleLeaveGroup} 
            headerText={""}
            state={confirmLeaveState}
            negative={true}
            ref={confirmLeaveRef}
        />

        { watchGroup && 
            <UpdateGroupNameDialog 
                ref={updateNameRef} 
                watchGroup={watchGroup} 
                setWatchGroup={setWatchGroup}        
            />
        }
        

        <Dialog headerText="Watch Group Settings" ref={ref}>
            <div className={styles.container}>
                <div className={styles.headerContainer}>
                    { watchGroup == null ?
                        <p className="info-text">Loading...</p> :
                        <>
                            <h3 id="watch-group-name">{watchGroup.name}</h3>
                            { watchGroup.isAdmin && 
                                <button aria-labelledby="watch-group-name" onClick={() => updateNameRef.current?.showModal()}>Edit</button> 
                            }
                        </>
                    }
                </div>
                <section>
                    <div className={styles.memberHeaderContainer}>
                        <h3>Members</h3>
                        { watchGroup?.isAdmin &&
                            <button 
                                aria-label="Invite Members"
                                onClick={() => inviteRef.current?.showModal()}
                            >
                                +
                            </button>
                        }
                    </div>
                    <ul className={`list-reset ${styles.memberListContainer}`}>
                        {
                            members.map(u =>
                                <li className={styles.memberList} key={u.id}>
                                    <div className={styles.memberDetailsContainer}>
                                        <div>
                                            <img
                                                className="profile"
                                                alt="profile picture"
                                                src={u.pfpPath}
                                            />
                                        </div>
                                        <div>
                                            <p>{u.username}</p>
                                        </div>
                                        <Link to={`/profile/${u.id}`} />
                                    </div>
                                    {
                                        u.accepted &&
                                        watchGroup?.isAdmin && 
                                        u.id != user?.id && 
                                        !u.isAdmin &&
                                            <button
                                                onClick={() => {
                                                    setPickedUser(u);
                                                    editRef.current?.showModal()
                                                }}
                                            >
                                                Edit
                                            </button>
                                    }
                                    {
                                        !u.accepted &&
                                            <button 
                                                disabled={watchGroup == null || !watchGroup.isAdmin}
                                                onClick={() => {
                                                    setPickedUser(u)
                                                    uninviteRef.current?.showModal()
                                                }}
                                            >
                                                { watchGroup?.isAdmin ?
                                                    "Cancel Invite" :
                                                    "Pending"
                                                }
                                            </button>
                                    }
                                </li>
                            )
                        }
                    </ul>
                    {
                        state.loading ?
                            <p className="info-text">Loading</p> :
                        state.error &&
                            <p className="error-text">{state.error}</p>
                    }
                </section>
                <div className={styles.buttonContainer}>
                    <button onClick={() => confirmLeaveRef.current?.showModal()}>Leave Group</button>
                </div>
            </div>
        </Dialog>
        </>
    )
}