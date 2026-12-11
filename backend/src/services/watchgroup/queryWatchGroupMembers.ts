import type { User, WatchGroupUser } from "../../../generated/prisma/client.ts";
import { prisma } from "../../lib/prisma.ts";

type QueryType = {
    users: (
        Pick<User, "id" | "username" | "pfpPath"> &
        Pick<WatchGroupUser, "accepted" | "isAdmin">
    )[] | null
};

export default async function queryWatchGroupMembers(id: number) {
    const data = await prisma.$queryRaw<QueryType[]>`
        SELECT 
            JSONB_AGG(
                JSONB_BUILD_OBJECT(
                    'id', u.id,
                    'username', u.username,
                    'pfpPath', u.pfp_path,
                    'isAdmin', wgu.is_admin,
                    'accepted', wgu.accepted
                )
            ) AS users
        FROM watch_group_user AS wgu
        INNER JOIN "user" AS u ON
            u.id = wgu.user_id
        WHERE wgu.watch_group_id = ${id}
    `
    if (data[0] === undefined)
        return null

    return data[0].users
}