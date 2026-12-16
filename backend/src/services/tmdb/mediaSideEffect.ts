import type { AppendToResponse, MovieDetails, AppendToResponseMovieKey, TvShowDetails, AppendToResponseTvKey } from "tmdb-ts";
import { prisma } from "../../lib/prisma.ts";
import type { MovieUpdateInput, SeriesUpdateInput } from "../../../generated/prisma/models.ts";

type Media = 
    {
        type: "movie"
        details: AppendToResponse<MovieDetails, AppendToResponseMovieKey[] | undefined, "movie">
    } |
    {
        type: "series",
        details: AppendToResponse<TvShowDetails, AppendToResponseTvKey[] | undefined, "tvShow">
    }

export default async function mediaSideEffect(media: Media) {
    if (media.type == "movie") {
        const baseMovieQuery = {
            title: media.details.title,
            originalTitle: media.details.original_title,
            overview: media.details.overview,
            posterPath: media.details.poster_path ? media.details.poster_path : "",
            backdropPath: media.details.backdrop_path ? media.details.backdrop_path : null,
            releaseDate: media.details.release_date,
            voteAverage: media.details.vote_average,
            runtime: media.details.runtime,
            status: media.details.status
        } satisfies MovieUpdateInput
        await prisma.movie.upsert({
            create: {
                id: media.details.id,
                ...baseMovieQuery
            },
            update: baseMovieQuery,
            where: { id: media.details.id }
        })
    }
    else {
        const baseSeriesQuery = {
            name: media.details.name,
            originalName: media.details.original_name,
            overview: media.details.overview,
            posterPath: media.details.poster_path,
            backdropPath: media.details.backdrop_path,
            firstAirDate: media.details.first_air_date,
            voteAverage: media.details.vote_average,
            status: media.details.status,
            seasons: media.details.seasons as object,
            inProduction: media.details.in_production
        } satisfies SeriesUpdateInput
        await prisma.series.upsert({
            create: {
                id: media.details.id,
                ...baseSeriesQuery
            },
            update: baseSeriesQuery,
            where: { id: media.details.id }
        })
    }
}