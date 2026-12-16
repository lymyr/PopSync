import type React from "react";
import type { User } from "../../auth/contexts/UserContext";
import authFetch from "../../auth/utils/authFetch";

export default async function handleRemoveMember(
    watchGroupId: number | string,
    userId : number | string,
    setUser: React.Dispatch<React.SetStateAction<User | null>>
) {
    try {
        const res = await authFetch(`/v1/watchgroups/${watchGroupId}/users/${userId}`, setUser, {method: "delete"})
        if (!res.ok)
            throw new Error("Something went wrong")
        return {success: true}
    }
    catch(e) {
        if (e instanceof Error)
            return {error: e.message}
        return {error: "Something went wrong"}
    }
}