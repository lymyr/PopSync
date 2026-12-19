import type { DefaultArgs } from "@prisma/client/runtime/client"
import type { WatchGroupMovieFindManyArgs, WatchGroupSeriesFindManyArgs } from "../../../generated/prisma/models.ts"

const takeAmount = 20

export const baseWatchGroupMovieQuery = {
    take: takeAmount,
    include: {
        movie: {
            select: {
                id: true,
                title: true,
                originalTitle: true,
                overview: true,
                posterPath: true,
                backdropPath: true,
                releaseDate: true,
                voteAverage: true,
                runtime: true,
                status: true,
            }
        }
    },
    omit: {
        watchGroupId: true,
        movieId: true
    },
    orderBy: [
        {dateUpdated: "desc"},
        {dateAdded: "desc"},
        {movieId: "asc"}
    ]
} satisfies WatchGroupMovieFindManyArgs<DefaultArgs>

export const baseWatchGroupSeriesQuery = {
    take: takeAmount,
    include: {
        series: {
            select: {
                id: true,
                name: true,
                originalName: true,
                overview:true,
                posterPath: true,
                backdropPath: true,
                firstAirDate: true,
                lastAirDate: true,
                voteAverage: true,
                inProduction: true,
                status: true
            }
        }
    },
    omit: {
        watchGroupId: true,
        seriesId: true
    },
    orderBy: [
        {dateUpdated: "desc"},
        {dateAdded: "desc"},
        {seriesId: "asc"}
    ]
} satisfies WatchGroupSeriesFindManyArgs<DefaultArgs>