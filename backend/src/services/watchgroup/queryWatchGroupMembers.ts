import type { User, WatchGroupUser } from "../../../generated/prisma/client.ts";
import { prisma } from "../../lib/prisma.ts";

type QueryType = (
    Pick<User, "id" | "username" | "pfpPath"> &
    Pick<WatchGroupUser, "accepted" | "isAdmin">
)[] | null
;

export default async function queryWatchGroupMembers(watchGroupId: number, lastUserId?: number | undefined) {
    if (lastUserId !== undefined && typeof lastUserId != "number")
        throw new Error("invalid lastUserId value")

    const query = `
        SELECT 
            u.id,
            u.username,
            u.pfp_path AS "pfpPath",
            wgu.is_admin AS "isAdmin",
            wgu.accepted
        FROM watch_group_user AS wgu
        INNER JOIN "user" AS u ON
            u.id = wgu.user_id
        WHERE 
            ${typeof lastUserId == "number" ? "u.id > $2 AND" : ""}
            wgu.watch_group_id = $1 AND
            wgu.accepted = true
        ORDER BY u.id ASC
        LIMIT 20
    `

    const data = await (lastUserId ? 
        prisma.$queryRawUnsafe<QueryType[]>(query, watchGroupId, lastUserId) :
        prisma.$queryRawUnsafe<QueryType[]>(query, watchGroupId)
    )

    return data
}