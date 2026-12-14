import { prisma } from "../../lib/prisma.ts";
import type { Movie, Series, User, WatchListMovie, WatchListSeries, WatchStatus } from "../../../generated/prisma/client.ts";

// adjust pick to match selects in raw prisma query
type UsersWatchlistType =
    Pick<WatchListMovie | WatchListSeries, 
        "status" | "rating" | "dateAdded" | "dateUpdated"
    > | 
    Pick<User, 
        "id" | "username" | "pfpPath"
    >

export interface WatchlistMovieComparisonTypes 
    extends Pick<Movie,
        "id" |
        "title" |
        "originalTitle" |
        "posterPath" |
        "backdropPath" |
        "voteAverage" |
        "releaseDate"
    > {
    users: UsersWatchlistType[]
}

export interface WatchlistSeriesComparisonTypes 
    extends Pick<Series,
        "id" |
        "name" |
        "originalName" |
        "posterPath" |
        "backdropPath" |
        "voteAverage" |
        "firstAirDate"
    > {
    users: UsersWatchlistType[]
}

class RawQueries {
    private static maxReturn: number = 20

    static getMovies = (
        currentUserId: number, 
        validatedUserIds: number[] | undefined, 
        lastMovie: Movie | undefined, 
        search: boolean,
        status: boolean,
    ) => {
        const stringUserIds = [currentUserId, ...validatedUserIds ? validatedUserIds : []].join(", ")
        return `
            SELECT 
                m.id, 
                m.title, 
                m.original_title as "originalTitle",
                m.poster_path as "posterPath",
                m.backdrop_path as "backdropPath",
                m.vote_average as "voteAverage",
                m.release_date as "releaseDate",
                (
                    SELECT (
                        JSONB_AGG(
                            JSONB_BUILD_OBJECT(
                                'id', u.id,
                                'username', u.username,
                                'pfpPath', u.pfp_path,
                                'rating', inner_wlm.rating,
                                'status', inner_wlm.status,
                                'dateAdded', inner_wlm.date_added,
                                'dateUpdated', inner_wlm.date_updated
                            )
                            ORDER BY inner_wlm.rating DESC, u.username
                        )
                    ) FROM "user" as u
                    LEFT JOIN watchlist_movie AS inner_wlm ON
                        u.id = inner_wlm.user_id
                        AND inner_wlm.movie_id = m.id
                    WHERE u.id IN (${stringUserIds})
                ) AS users
            FROM movie AS m
            INNER JOIN watchlist_movie AS wlm ON 
                m.id = wlm.movie_id 
            WHERE
                wlm.user_id IN (${validatedUserIds ? validatedUserIds.join(", ") : currentUserId})
                ${lastMovie ?
                    `AND m.id > ${lastMovie.id}
                    ` : ""}
                ${ search ? "AND (UPPER(m.title) LIKE $1 OR UPPER(m.original_title) LIKE $1)" : "" }
                ${ status ? `AND wlm.status = ${search ? "$2" : "$1"}` : ""}
            GROUP BY m.id
            ORDER BY m.id ASC
            LIMIT ${this.maxReturn}
        `
    }

    static getSeries = (
        currentUserId: number, 
        validatedUserIds: number[] | undefined, 
        lastSeries: Series | undefined, 
        search: boolean,
        status: boolean
    ) => {
        const stringUserIds = [currentUserId, ...validatedUserIds ? validatedUserIds : []].join(", ")
        return `
            SELECT
                s.id, 
                s.name, 
                s.original_name as "originalName",
                s.poster_path as "posterPath",
                s.backdrop_path as "backdropPath",
                s.vote_average as "voteAverage",
                s.first_air_date as "firstAirDate",
                (
                    SELECT (
                        JSONB_AGG(
                            JSONB_BUILD_OBJECT(
                                'id', u.id,
                                'username', u.username,
                                'pfpPath', u.pfp_path,
                                'rating', inner_wls.rating,
                                'status', inner_wls.status,
                                'dateAdded', inner_wls.date_added,
                                'dateUpdated', inner_wls.date_updated
                            )
                            ORDER BY inner_wls.rating DESC, u.username
                        )
                    ) FROM "user" as u
                    LEFT JOIN watchlist_series AS inner_wls ON
                        u.id = inner_wls.user_id
                        AND inner_wls.series_id = s.id
                    WHERE u.id IN (${stringUserIds})
                ) AS users
            FROM series AS s
            INNER JOIN watchlist_series AS wls ON 
                s.id = wls.series_id
            WHERE
                wls.user_id IN (${validatedUserIds ? validatedUserIds.join(", ") : currentUserId})
                ${lastSeries ?
                    ` AND s.id > ${lastSeries.id}` : ""}
                ${ search ? "AND (UPPER(s.name) LIKE $1 OR UPPER(s.original_name) LIKE $1)" : "" }
                ${ status ? `AND wls.status = ${search ? "$2" : "$1"}` : ""}
            GROUP BY s.id
            ORDER BY s.id ASC
            LIMIT ${this.maxReturn}
        `
    }
}

type query = {
    lastMovie: Movie | undefined,
    lastSeries: Series | undefined,
    search: string | undefined,
    status: WatchStatus | undefined
}

export default async function queryWatchlist(
    validatedCurrentUserId: number, 
    toCompareWithValidatedUserIds?: number[],
    query?: query
) {
    // paranoid check in case of sql injection
    [validatedCurrentUserId, ...toCompareWithValidatedUserIds ? toCompareWithValidatedUserIds : []].map(id => {
        if (typeof id != "number")
            throw new Error("userId is not an integer")
        return id
    }) 

    const params = []
    if (query?.search)
        params.push(`%${query.search.toUpperCase()}%`)
    if (query?.status)
        params.push(query.status)

    const queryTasks = [
        prisma.$queryRawUnsafe<WatchlistMovieComparisonTypes[]>(
            RawQueries.getMovies(
                validatedCurrentUserId, 
                toCompareWithValidatedUserIds, 
                query?.lastMovie, 
                query?.search ? true : false,
                query?.status ? true : false
            ),
            ...params
        ),
        prisma.$queryRawUnsafe<WatchlistSeriesComparisonTypes[]>(
            RawQueries.getSeries(
                validatedCurrentUserId, 
                toCompareWithValidatedUserIds, 
                query?.lastSeries, 
                query?.search ? true : false,
                query?.status ? true : false
            ),
            ...params
        )
    ]

    const [userMovies, userSeries] = await Promise.all(queryTasks)
    return {
        movies: userMovies,
        series: userSeries
    }
}