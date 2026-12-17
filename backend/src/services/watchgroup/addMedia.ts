import type { Movie, Series } from "../../../generated/prisma/client.ts";
import type { WatchGroupMovieSelect, WatchGroupSeriesSelect } from "../../../generated/prisma/models.ts";
import { prisma } from "../../lib/prisma.ts";
import toSnakeCase from "../../utils/toSnakeCase.ts";
import getMediaDetails from "../tmdb/getMediaDetails.ts";

interface Media {
    type: "movie" | "series";
    id: number
}

export default async function addMedia(watchGroupId: number, media: Media) {
    const wgSelects = {
        status: true,
        dateAdded: true,
        dateUpdated: true
    } satisfies WatchGroupMovieSelect | WatchGroupSeriesSelect

    if (media.type == "movie") {
        const movie = await prisma.movie.findUnique({where: {id: media.id}})
        if (movie) {
            const wgMovie = await prisma.watchGroupMovie.create({
                data: {
                    movieId: media.id,
                    watchGroupId
                },
                select: wgSelects
            })
            return {...wgMovie, movie}
        }
        // fetch via tmdb api with save to db side effect
        const newMovie = await getMediaDetails("movie", media.id)
        const wgMovie = await prisma.watchGroupMovie.create({
            data: {
                movieId: media.id,
                watchGroupId
            },
            select: wgSelects
        })
        // note: this has extra properties but i think some network overhead is better than extra queries
        return {
            ...wgMovie,
            movie: toSnakeCase<Movie>(newMovie)
        }
    }
    else if (media.type == "series") {
        const series = await prisma.series.findUnique({where: {id: media.id}})
        if (series) {
            const wgSeries = await prisma.watchGroupSeries.create({
                data: {
                    watchGroupId,
                    seriesId: media.id
                },
                select: wgSelects
            })
            return { ...wgSeries, series }
        }
        // fetch via tmdb api with save to db side effect
        const newSeries = await getMediaDetails("series", media.id)
        const wgSeries = await prisma.watchGroupSeries.create({
            data: {
                watchGroupId,
                seriesId: media.id
            },
            select: wgSelects
        })
        // note: this have extra properties but i think some network overhead is better than extra queries
        return {
            ...wgSeries,
            series: toSnakeCase<Series>(newSeries)
        }
    }
    else 
        throw new Error("unknown media type")
}