import type { User } from "../../auth/contexts/UserContext";
import authFetch from "../../auth/utils/authFetch";
import type { WatchGroup } from "../contexts/watchGroupListContext";

interface Msg {
    msg: string
}

interface ValidationErrors {
    validationErrors?: {
        name: Msg;
        members: Msg;
    }
}

export default async function handleCreateWatchGroup(
    users: Omit<User, "description">[],
    setUser: React.Dispatch<React.SetStateAction<User | null>>,
    groupName: string = ""
) {
    try {
        const body = {
            name: groupName,
            members: users.map(u => {
                return {
                    userId: u.id,
                    // initially allowed to assign admin role on backend 
                    // but ill leave it like this for now
                    isAdmin: false 
                }
            })
        }
        const res = await authFetch(
            "/v1/watchgroups", 
            setUser, 
            { method: "post" },
            JSON.stringify(body)
        )
        if (!res.ok) {
            if (res.headers.get("content-type")?.includes("application/json")) {
                const errJson = (await res.json() as ValidationErrors)
                if (errJson.validationErrors)
                    return { error: errJson.validationErrors }
                throw new Error("Something went wrong")
            }
        }
        const json = (await res.json() as {data: WatchGroup}).data
        return json
    }
    catch(e) {
        if (e instanceof Error)
            return {error: e.message}
        else
            return {error: "Something went wrong"}
    }
}