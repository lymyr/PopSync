import { useContext, useRef, useState } from "react";
import Dialog from "../../../components/Dialog";
import removeNullType from "../../../features/generic/utils/removeNullType";
import styles from "./EditProfileDialog.module.css"
import UserContext from "../../../features/auth/contexts/UserContext";
import type { ProfileState } from "./ProfileInfo";
import authFetch from "../../../features/auth/utils/authFetch";
import handleUpdateProfile, { type ReturnErrorType } from "../../../features/profile/handlers/handleUpdateProfile";

interface Body {
    description: string;
    profilePicture: null | File
}

interface Props {
    ref: React.RefObject<HTMLDialogElement | null>;
    profileState: ProfileState;
    setProfileState: React.Dispatch<React.SetStateAction<ProfileState>>
}

interface LoadErrorState {
    loading: boolean;
    error: null | ReturnErrorType["error"] | string | {pfpDeleteError: string}
}

export default function EditProfileDialog({ref, profileState, setProfileState}: Props) {
    const [formData, setFormData] = useState<Body>({
        description: profileState.data ? profileState.data.description : "",
        profilePicture: null
    })
    const {user, setUser} = removeNullType(useContext(UserContext))
    const formRef = useRef<HTMLFormElement>(null)

    const [state, setState] = useState<LoadErrorState>({ loading: false, error: null })

    return (
        <Dialog
            headerText="Edit Profile"
            ref={ref}
            disableClose={state.loading}
        >
            <form 
                className={styles.container}
                ref={formRef}
                onSubmit={async (e) => {
                    e.preventDefault()
                    setState({loading: true, error: null})
                    const res = await handleUpdateProfile(formData)
                    if (res.type == "error") 
                        return setState({loading: false, error: res.error})
                    ref.current?.close()
                    setProfileState({...profileState, 
                        data: 
                            profileState.data ? {
                                ...profileState.data, 
                                description: res.data.description, 
                                pfpPath: res.data.pfpPath
                            } : 
                            null
                    })
                    setUser(user ? {...user, pfpPath: res.data.pfpPath, description: res.data.description } : null)
                    setFormData({...formData, profilePicture: null})
                    formRef.current?.reset()
                    setState({loading: false, error: null})
                }}
            >
                <div>
                    { 
                        <div className={styles.pfpPreviewContainer}>
                            <div className={styles.profilePreviewButton}>
                                {
                                    !formData.profilePicture && 
                                    !(/gravatar/.test(profileState.data ? profileState.data.pfpPath : "")) &&
                                    <button
                                        type="button"
                                        className="negativeActionBtn"
                                        onClick={async () => {
                                            setState({loading: true, error: null})
                                            try {
                                                const res = await authFetch('/v1/users/pfp', setUser, {method: "delete"})
                                                if (!res.ok)
                                                    throw new Error("Something went wrong")
                                                const json = await res.json() as {data: string}
                                                setProfileState({...profileState,
                                                    data:
                                                        profileState.data ? {
                                                            ...profileState.data,
                                                            pfpPath: json.data
                                                        } :
                                                        null
                                                })
                                                setUser(user ? {...user, pfpPath: json.data } : null)
                                                setFormData({...formData, profilePicture: null})
                                                setState({loading: false, error: null})
                                                ref.current?.close();
                                            }
                                            catch(e) {
                                                if (e instanceof Error)
                                                    setState({loading: false, error: {pfpDeleteError: e.message}})
                                                else
                                                    setState({loading: false, error: {pfpDeleteError: "something went wrong"}})
                                            }
                                            
                                        }}
                                        disabled={state.loading}
                                    >
                                        Delete Current Profile
                                    </button>
                                }
                                {
                                    state.error !== null && 
                                    typeof state.error == "object" && 
                                    "pfpDeleteError" in state.error &&
                                        <p className="error-text">{state.error.pfpDeleteError}</p>
                                }
                                <img
                                    className="profile"
                                    alt="profile picture preview"
                                    src={ formData.profilePicture ?
                                        URL.createObjectURL(formData.profilePicture) :
                                        profileState.data?.pfpPath
                                    }
                                />
                            </div>
                        </div>
                    }
                    <div className={styles.uploadInputContainer}>
                        <label htmlFor="pfp-input">Profile Picture</label>
                        <p className="info-text">1MB max (.webp, .avif, .jpg, .jpeg, .png, .gif)</p>
                        <input
                            id="pfp-input"
                            type="file"
                            onChange={(e) => {
                                setFormData({
                                    ...formData,
                                    profilePicture: e.target.files && e.target.files[0]
                                })
                                if (typeof state.error == "object" && state.error !== null && "pfpDeleteError" in state.error)
                                    setState({...state, error: null})
                            }}
                            disabled={state.loading}
                        />
                        {/* sync with multer.ts fileFilter */}
                        {
                            state.error !== null && typeof state.error !== "string" && "fileError" in state.error &&
                                <p className="error-text">{state.error.fileError}</p>
                        }
                        <button 
                            type="button"
                            onClick={() => {
                                setFormData({...formData, profilePicture: null})
                                formRef.current?.reset()
                            }}
                            disabled={state.loading}
                        >
                            Clear
                        </button>
                    </div>
                </div>
                <div>
                    <label htmlFor="description">Description</label>
                    <textarea 
                        id="description" 
                        value={formData.description}
                        onChange={(e) => setFormData({...formData, description: e.target.value})}
                        disabled={state.loading}
                    />
                    {
                        state.error !== null ?
                            typeof state.error == "string" ?
                                <p className="error-text">{state.error}</p> :
                            "validationErrors" in state.error &&
                                <p className="error-text">{state.error.validationErrors.description.msg}</p>
                        : undefined
                    }
                </div>
                <button 
                    className="actionBtn" 
                    disabled={state.loading}
                >
                    Save
                </button>
            </form>
        </Dialog>
    )
}