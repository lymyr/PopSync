import { Link } from "react-router";
import styles from "./ConnectionCard.module.css"
import handleRemoveConnection from "../../../features/connections/handlers/handleRemoveConnection";
import removeNullType from "../../../features/generic/utils/removeNullType";
import { useContext, useState } from "react";
import UserContext from "../../../features/auth/contexts/UserContext";
import type { LoadingErrorState } from "../../../types/LoadingErrorState";
import handleAcceptRequest from "../../../features/connections/handlers/handleAcceptRequest";
import type { Connection } from "../../../types/connection/Connection";
import type { CardState } from "../../../types/connection/CardState";

interface Props {
    userDetails: Connection["sender"] | Connection["receiver"]
    status: Connection["status"]
    date: Date
}

export default function ConnectionCard({ userDetails, status, date }: Props) {
    const {setUser} = removeNullType(useContext(UserContext))
    const [buttonState, setButtonState] = useState<LoadingErrorState>({
        loading: false,
        error: null
    })
    const [cardState, setCardState] = useState<CardState>(status == "ACCEPTED" ? "display" : "pending")
    return (
            <div className={styles.container}>
                <Link to={`/profile/${userDetails.id}`} className={styles.profileLink}/>
                <img
                    src={userDetails.pfpPath}
                    alt="profile picture"
                />
                <div>
                    <div>
                        <p>{userDetails.username}</p>
                        <p>
                            {cardState == "display" && <span>Connection since</span>}
                            {`${date.toDateString()}`}
                        </p>
                    </div>
                    {
                        cardState == "pending" &&
                            <div className={styles.btnContainer}>
                                <button
                                    onClick={() => handleRemoveConnection(
                                        setUser,
                                        setButtonState,
                                        {
                                            from: "connections",
                                            userId: userDetails.id,
                                            cardState,
                                            setCardState
                                        }
                                    )}
                                    disabled={buttonState.loading}
                                >
                                    Reject
                                </button>
                                <button
                                    disabled={buttonState.loading}
                                    onClick={() => handleAcceptRequest(
                                        setUser,
                                        setButtonState,
                                        {
                                            from: "connections",
                                            userId: userDetails.id,
                                            cardState,
                                            setCardState
                                        }
                                    )}
                                >
                                    Accept
                                </button>
                            </div>
                    }
                    {
                        (cardState == "accepted" || cardState == "rejected") &&
                            <div className={styles.btnContainer}>
                                <button disabled={true}>
                                    {cardState == "accepted" ? "Accepted" : "Rejected"}
                                </button>
                            </div>
                    }
                    { buttonState.error && <p className="error-text">{buttonState.error}</p> }
                </div>
            </div>
    )
}