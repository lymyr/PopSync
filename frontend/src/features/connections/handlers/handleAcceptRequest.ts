import type { User } from "../../auth/contexts/UserContext"
import authFetch from "../../auth/utils/authFetch"
import type { OriginProps } from "../../../types/connection/OriginProps"
import type { LoadingErrorState } from "../../../types/LoadingErrorState"

export default async function handleAcceptRequest(
    setUser: React.Dispatch<React.SetStateAction<User | null>>,
    setButtonState: React.Dispatch<React.SetStateAction<LoadingErrorState>>,
    origin: OriginProps
) {
    try {
        setButtonState({
            loading: true,
            error: null
        })
        // reverts to pending if !res.ok
        if (origin.from == "connections")
            origin.setCardState("accepted")
        const res = await authFetch(
            origin.from == "profile" ?
                `/v1/connections/${origin.profileState.data?.id}` :
                `/v1/connections/${origin.userId}`, 
            setUser, 
            {method: "put"}
        )
        if (res.ok) {
            if (origin.from == "profile") {
                if (origin.profileState.data === null)
                    throw new Error("profileState data is null")
                if (origin.profileState.data.connection == null)
                    throw new Error("profileState data connection is null")

                origin.setProfileState({
                    ...origin.profileState,
                    data: {
                        ...origin.profileState.data,
                        connection: {
                            ...origin.profileState.data.connection,
                            status: "accepted"
                        }
                    }
                })
            }
            setButtonState({ loading: false, error: null })
        }
        
        else {
            if (res.headers.get("content-type")?.includes("application/json")) {
                const json = await res.json()
                if (json.validationErrors?.id)
                    throw new Error(json.validationErrors.id.msg)
            }
            throw new Error("something went wrong")
        }
        
    }
    catch(e) {
        if (origin.from == "connections")
            origin.setCardState("pending")
        if (e instanceof Error)
            setButtonState({
                loading: false,
                error: e.message
            })
        else
            setButtonState({
                loading: false,
                error: "something went wrong"
            })
    }
}