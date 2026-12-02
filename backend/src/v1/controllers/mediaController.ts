import type { Request, Response } from "express";
import type { SearchQuery } from "../../middleware/validation/MediaValidation.ts";
import getMediaDetails from "../../services/tmdb/getMediaDetails.ts";
import searchTmdb from "../../services/tmdb/searchTmdb.ts";
import { prisma } from "../../lib/prisma.ts";

export async function searchResults(req: Request<{}, {}, {}, SearchQuery>, res: Response) {
    const data = await searchTmdb(req.query.type, req.query.query, req.query.page)
    res.json({ data })
}

export async function getSeriesDetails(req: Request<{id: number}>, res: Response) {
    const [seriesDetails, watchlist] = await Promise.all([
        getMediaDetails("series", req.params.id),
        prisma.watchListSeries.findUnique({where: {userId_seriesId: {
            seriesId: req.params.id,
            userId: req.user?.id as number
        }}})
    ])
    res.json({ data: {
        ...seriesDetails,
        watchlist
    } })
}

export async function getMovieDetails(req: Request<{id: number}>, res: Response) {
    const [movieDetails, watchlist] = await Promise.all([
        getMediaDetails("movie", req.params.id),
        prisma.watchListMovie.findUnique({where: {userId_movieId: {
            movieId: req.params.id,
            userId: req.user?.id as number
        }}})
    ])
    res.json({ data: {
        ...movieDetails,
        watchlist
    } })
}