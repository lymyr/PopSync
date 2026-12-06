import { useContext, useEffect, useRef, useState } from "react"
import removeNullType from "../../../features/generic/utils/removeNullType"
import EditProfileDialog from "./EditProfileDialog"
import styles from "./ProfileInfo.module.css"
import UserContext from "../../../features/auth/contexts/UserContext"
import authFetch from "../../../features/auth/utils/authFetch"
import SectionText from "../../../components/SectionText"
import handleAddConnection from "../../../features/connections/handlers/handleAddConnection"
import handleRemoveConnection from "../../../features/connections/handlers/handleRemoveConnection"
import handleAcceptRequest from "../../../features/connections/handlers/handleAcceptRequest"
import type { LoadingErrorState } from "../../../types/LoadingErrorState"
import { Link } from "react-router"

interface Profile {
    id: number;
    username: string;
    description: string;
    pfpPath: string;
    isGuest: boolean;
    connection: 
        {
            senderId: number;
            receiverId: number;
            status: "pending" | "accepted";
            dateAdded: Date;
            dateUpdated: Date;
        } | 
        null
}

export interface ProfileState {
    data: Profile | null;
    loading: boolean;
    error: null | string;
}

export default function ProfileInfo({userId} : {userId: number | string}) {
    const {user, setUser} = removeNullType(useContext(UserContext))

    const [profileState, setProfileState] = useState<ProfileState>({
        data: null,
        loading: false,
        error: null
    })

    const [buttonState, setButtonState] = useState<LoadingErrorState>({
        loading: false,
        error: null
    })
    const editProfileDialogRef = useRef<HTMLDialogElement>(null)

    const isUser = user?.id === profileState.data?.id
    const hasSentReq = 
        profileState.data?.connection?.status == "pending" && 
        profileState.data.connection.senderId == user?.id
    const hasPendingReq = 
        profileState.data?.connection?.status == "pending" && 
        profileState.data.connection.receiverId == user?.id
    const isConnection = profileState.data?.connection?.status == "accepted"
    
    useEffect(() => {
        // update stale profile info just in case some funkiness happened with cloudinary =~=
        if (isUser && profileState.data?.pfpPath && user) {
            setUser({...user, pfpPath: profileState.data.pfpPath})
        }

        const controller = new AbortController();
        (async () => {
            try {
                setProfileState({
                    data: null,
                    loading: true,
                    error: null
                })
                const res = await authFetch(`/v1/users/${userId}`, setUser, {signal: controller.signal})
                if (res.ok) {
                    const json = await res.json() as {data: Profile}
                    setProfileState({
                        data: json.data,
                        loading: false,
                        error: null
                    })
                }
                else
                    throw new Error("something went wrong")
            }
            catch(e) {
                if (e instanceof Error && e.name != "AbortError")
                    setProfileState({
                        data: null,
                        loading: false,
                        error: e.message
                    })
                else if (!(e instanceof Error))
                    setProfileState({
                        data: null,
                        loading: false,
                        error: "error fetching profile"
                    })
            }
        })();

        return () => controller.abort()
        
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [setUser, userId])
    
    return (
        <div className={styles.container}>
            {
                profileState.error !== null ?
                    <SectionText text={profileState.error} /> :
                profileState.loading ?
                    <SectionText text="Loading..." /> :
                profileState.data ?
                <>
                    <EditProfileDialog 
                        ref={editProfileDialogRef}
                        profileState={profileState}
                        setProfileState={setProfileState}
                    />
                    <div className={styles.coverPhoto}></div>

                    <section className={styles.profileContainer}>
                        <img src={profileState.data.pfpPath} alt="profile picture" className="profile"/>
                        <div>
                            <div className={styles.infoContainer}>
                                <h3>{profileState.data.username}</h3>
                            </div>
                            <div className={styles.btnContainer}>
                                {
                                    isUser ?
                                        <button onClick={() => editProfileDialogRef.current?.showModal()}>
                                            Edit Profile
                                        </button>
                                    : hasSentReq ?
                                        <button
                                            onClick={() => handleRemoveConnection(
                                                setUser,
                                                setButtonState, 
                                                {
                                                    from: "profile",
                                                    profileState,
                                                    setProfileState,
                                                }
                                            )}
                                            disabled={buttonState.loading}
                                        >
                                            Cancel Request
                                        </button>
                                    : hasPendingReq ?
                                        <div>
                                            <button
                                                onClick={() => handleRemoveConnection(
                                                    setUser,
                                                    setButtonState, 
                                                    {
                                                        from: "profile",
                                                        profileState,
                                                        setProfileState,
                                                    }
                                                )}
                                                disabled={buttonState.loading}
                                            >
                                                Reject Request
                                            </button>
                                            <button 
                                                onClick={() => handleAcceptRequest(
                                                    setUser,
                                                    setButtonState,
                                                    {
                                                        from: "profile",
                                                        profileState,
                                                        setProfileState,
                                                    }
                                                )}
                                                className={styles.colored}
                                                disabled={buttonState.loading}
                                            >
                                                Accept Request
                                            </button>
                                        </div>
                                    : isConnection ?
                                        <div>
                                            <button
                                                onClick={() => handleRemoveConnection(
                                                    setUser,
                                                    setButtonState,
                                                    {
                                                        from: "profile",
                                                        profileState,
                                                        setProfileState,
                                                    }
                                                )}
                                                disabled={buttonState.loading}
                                            >
                                                Remove Connection
                                            </button>
                                            <button
                                                className={`${`actionBtn ${styles.watchlistBtn}`}`}
                                            >
                                                <Link to={`/profile/${userId}/watchlist`}>
                                                </Link>
                                                Watchlist
                                            </button>
                                        </div>
                                    :
                                        <button 
                                            className={styles.colored}
                                            onClick={() => handleAddConnection(
                                                setUser, 
                                                setButtonState,
                                                {  
                                                    from: "profile",
                                                    user,
                                                    profileState, 
                                                    setProfileState,
                                                }
                                            )}
                                            disabled={buttonState.loading}
                                        >
                                            Add User
                                        </button>
                                }
                            </div>
                            {   // todo: turn into toast in the future
                                buttonState.error && 
                                    <p className="error-text">{buttonState.error}</p>
                            }
                            <div>
                                <p className={styles.description}>{profileState.data.description ? profileState.data.description : "This user has no description."}</p>
                            </div>
                        </div>
                    </section>
                </> :
                <SectionText text="User not found." />
            }
            
        </div>
    )
}