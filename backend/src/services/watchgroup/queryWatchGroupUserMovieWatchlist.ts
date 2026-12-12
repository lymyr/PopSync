import type { WatchStatus } from "../../../generated/prisma/enums.ts";
import type { Decimal } from "../../../generated/prisma/internal/prismaNamespace.ts";
import { prisma } from "../../lib/prisma.ts";

export type WatchGroupUserWatchlistType = {
    id: number;
    username: string;
    pfpPath: string;
    status: WatchStatus | null;
    rating: Decimal | null;
    dateUpdated: Date | null;
    dateAdded: Date | null;
}

type IdProps = {movieId: number} | {seriesId: number}

export default async function queryWatchGroupUserMovieWatchlist(
    watchGroupId: number,
    type: IdProps, 
    lastUserId?: number | undefined,
    search?: string // TODO: REMOVE LOWER() ONCE USERNAME IS COSTRAINED/VALIDATED TO ONLY HAVE LOWERCASED CHARS
) {
    if (lastUserId !== undefined && typeof lastUserId != "number")
        throw new Error("invalid lastUserId")

    let formattedSearch: string | undefined = undefined
    if (search)
        formattedSearch = `%${search.toLowerCase()}%`

    const query = `
        ${ typeof lastUserId == "number" ?
                `WITH last_wl AS (
                    SELECT 
                        u.id AS user_id, 
                        wl.date_added,
                        wl.date_updated
                    FROM "user" AS u
                    INNER JOIN watch_group_user AS wgu ON
                        wgu.user_id = u.id
                    LEFT JOIN ${"movieId" in type ? "watchlist_movie" : "watchlist_series"} AS wl ON
                        wl.user_id = u.id AND
                        ${ "movieId" in type ? `wl.movie_id = ${type.movieId}` : `wl.series_id = ${type.seriesId}`}
                    WHERE
                        u.id = '${lastUserId}' AND
                        wgu.watch_group_id = '${watchGroupId}'
                )` : ""
        }
        SELECT 
            u.id,
            u.username,
            u.pfp_path AS "pfpPath",
            wl."status",
            wl.rating,
            wl.date_updated AS "dateUpdated",
            wl.date_added AS "dateAdded"
        FROM watch_group_user AS wgu
        INNER JOIN "user" AS u ON
            u.id = wgu.user_id
        LEFT JOIN ${"movieId" in type ? "watchlist_movie" : "watchlist_series"} AS wl ON
            u.id = wl.user_id AND
            ${ "movieId" in type ? `wl.movie_id = ${type.movieId}` : `wl.series_id = ${type.seriesId}`}
        WHERE
            wgu.watch_group_id = ${watchGroupId} AND
            wgu.accepted = true
            ${
                typeof lastUserId == "number" ? ` AND (
                    (
                        (SELECT last_wl.date_updated FROM last_wl) IS NOT NULL AND
                        wl.date_updated IS NOT NULL AND (
                            wl.date_updated < (SELECT last_wl.date_updated FROM last_wl) OR
                            (
                                wl.date_updated = (SELECT last_wl.date_updated FROM last_wl) AND 
                                (
                                    wl.date_added < (SELECT last_wl.date_added FROM last_wl) OR 
                                    (
                                        wl.date_added = (SELECT last_wl.date_added FROM last_wl) AND
                                        u.id > (SELECT last_wl.user_id FROM last_wl)
                                    )
                                )
                            )
                        )
                    ) OR
                    (
                        wl.date_updated IS NULL AND 
                        (SELECT last_wl.date_updated FROM last_wl) IS NOT NULL
                    ) OR
                    (
                        wl.date_updated IS NULL AND
                        (SELECT last_wl.date_updated FROM last_wl) IS NULL AND
                        u.id > (SELECT last_wl.user_id FROM last_wl)
                    ) 
                )` : ""
        }
        ${
            formattedSearch ? `AND (
                LOWER(u.username) LIKE $1
            )` : ""
        }
        ORDER BY
            wl.date_updated DESC NULLS LAST, 
            wl.date_added DESC NULLS LAST, 
            u.id ASC
        LIMIT 20
    `

    const data = await (
        formattedSearch ? 
            prisma.$queryRawUnsafe<WatchGroupUserWatchlistType[]>(query, formattedSearch) :
            prisma.$queryRawUnsafe<WatchGroupUserWatchlistType[]>(query)
    )
    return data
}