import { prisma } from "../../lib/prisma.ts";
import type { MovieUpdateInput, SeriesUpdateInput } from "../../../generated/prisma/models.ts";
import type { Movie, Series } from "../../../generated/prisma/client.ts";

export default async function mediaSideEffect(media: Movie | Series) {
    if ("title" in media) {
        const baseMovieQuery = {
            title: media.title,
            originalTitle: media.originalTitle,
            overview: media.overview,
            posterPath: media.posterPath,
            backdropPath: media.backdropPath,
            releaseDate: media.releaseDate,
            voteAverage: media.voteAverage,
            runtime: media.runtime,
            status: media.status
        } satisfies MovieUpdateInput
        await prisma.movie.upsert({
            create: {
                id: media.id,
                ...baseMovieQuery
            },
            update: baseMovieQuery,
            where: { id: media.id }
        })
    }
    else {
        const baseSeriesQuery = {
            name: media.name,
            originalName: media.originalName,
            overview: media.overview,
            posterPath: media.posterPath,
            backdropPath: media.backdropPath,
            firstAirDate: media.firstAirDate,
            voteAverage: media.voteAverage,
            status: media.status,
            seasons: media.seasons as object,
            inProduction: media.inProduction
        } satisfies SeriesUpdateInput
        await prisma.series.upsert({
            create: {
                id: media.id,
                ...baseSeriesQuery
            },
            update: baseSeriesQuery,
            where: { id: media.id }
        })
    }
}