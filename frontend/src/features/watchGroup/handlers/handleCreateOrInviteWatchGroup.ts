import type { User } from "../../auth/contexts/UserContext";
import authFetch from "../../auth/utils/authFetch";
import type { WatchGroup } from "../../../types/watchGroup/WatchGroup";

interface Body {
    members: {
        userId: number;
        isAdmin: boolean;
    }[]
    name?: string
}

interface Msg {
    msg: string
}

interface ValidationErrors {
    validationErrors?: {
        name?: Msg;
        members?: Msg;
    }
}

type Purpose = 
    {
        type: "create"
        groupName: string
    } |
    {
        type: "invite"
        watchGroupId: number | string
    }

export default async function handleCreateOrInviteWatchGroup(
    usersToBeInvited: Omit<User, "description">[],
    setUser: React.Dispatch<React.SetStateAction<User | null>>,
    opts: Purpose,
) {
    try {
        const body: Body = {
            members: usersToBeInvited.map(u => {
                return {
                    userId: u.id,
                    // initially allowed to assign admin role on backend 
                    // but ill leave it like this for now
                    isAdmin: false 
                }
            })
        }
        if (opts.type == "create")
            body.name = opts.groupName

        const res = await authFetch(
            opts.type == "create" ? "/v1/watchgroups" : `/v1/watchgroups/${opts.watchGroupId}/users`, 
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
        const json = (await res.json() as {data: WatchGroup | {count: number}}).data
        return json
    }
    catch(e) {
        if (e instanceof Error)
            return {error: e.message}
        else
            return {error: "Something went wrong"}
    }
}