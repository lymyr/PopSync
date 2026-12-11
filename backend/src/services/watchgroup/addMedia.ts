import { prisma } from "../../lib/prisma.ts";
import getMediaDetails from "../tmdb/getMediaDetails.ts";

interface Media {
    type: "movie" | "series";
    id: number
}

export default async function addMedia(watchGroupId: number, media: Media) {
    if (media.type == "movie") {
        const movie = await prisma.movie.findUnique({where: {id: media.id}})
        if (movie) {
            await prisma.watchGroupMovie.create({
                data: {
                    movieId: media.id,
                    watchGroupId
                }
            })
            return movie
        }
        // fetch via tmdb api with save to db side effect
        const newMovie = await getMediaDetails("movie", media.id)
        await prisma.watchGroupMovie.create({
            data: {
                movieId: media.id,
                watchGroupId
            }
        })
        // note: this has extra properties but i think some network overhead is better than extra queries
        return newMovie
    }
    else if (media.type == "series") {
        const series = await prisma.series.findUnique({where: {id: media.id}})
        if (series) {
            await prisma.watchGroupSeries.create({
                data: {
                    watchGroupId,
                    seriesId: media.id
                }
            })
            return series
        }
        // fetch via tmdb api with save to db side effect
        const newSeries = await getMediaDetails("series", media.id)
        await prisma.watchGroupSeries.create({
            data: {
                watchGroupId,
                seriesId: media.id
            }
        })
        // note: this have extra properties but i think some network overhead is better than extra queries
        return newSeries
    }
    else 
        throw new Error("unknown media type")
}