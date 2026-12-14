import type { Request, Response } from "express";
import { prisma } from "../../lib/prisma.ts";
import type { BodyPayload, QueryParams } from "../../middleware/validation/WatchListValidation.ts";
import queryWatchlist from "../../services/watchlist/queryWatchlist.ts";
import { matchedData } from "express-validator";

export async function getWatchList(req: Request<{userId: number}>, res: Response) {
    const query = matchedData(req, {includeOptionals: true}) as QueryParams
    const data = await queryWatchlist(req.user?.id as number, [req.params.userId], {
        lastMovie: req.lastMovie,
        lastSeries: req.lastSeries,
        search: query.search,
        status: query.status
    })
    res.json({ data })
}

export async function addToMovieWatchList(req: Request<{}, {}, BodyPayload>, res: Response) {
    const userId = req.user?.id as number
    const data = await prisma.watchListMovie.create({
        data: {
            userId,
            movieId: req.body.id,
            status: req.body.status,
            rating: req.body.rating
        }
    })
    res.status(201).json({data})
}

export async function updateMovieWatchList(req: Request<{movieId: number}, {}, Omit<BodyPayload, "id">>, res: Response) {
    const userId = req.user?.id as number
    const data = await prisma.watchListMovie.update({
        where: {
            userId_movieId: {
                userId,
                movieId: req.params.movieId
            }
        },
        data: {
            status: req.body.status,
            rating: req.body.rating
        }
    })

    res.status(200).json({data})
}

export async function deleteMovieWatchList(req: Request<{movieId: number}, {}, {}>, res: Response) {
    const userId = req.user?.id as number

    await prisma.watchListMovie.delete({
        where: {
            userId_movieId: {
                userId,
                movieId: req.params.movieId
            }
        }
    })
    res.sendStatus(200)
}

export async function addToSeriesWatchList(req: Request<{}, {}, BodyPayload>, res: Response) {
    const userId = req.user?.id as number
    const data = await prisma.watchListSeries.create({
        data: {
            userId,
            seriesId: req.body.id,
            status: req.body.status
        }
    })
    res.status(201).json({data})
}


export async function updateSeriesWatchList(req: Request<{seriesId: number}, {}, Omit<BodyPayload, "id">>, res: Response) {
    const userId = req.user?.id as number
    
    const data = await prisma.watchListSeries.update({
        where: {
            userId_seriesId: {
                userId,
                seriesId: req.params.seriesId
            }
        },
        data: {
            status: req.body.status,
            rating: req.body.rating
        }
    })

    res.status(200).json({data})
}

export async function deleteSeriesWatchList(req: Request<{seriesId: number}, {}, {}>, res: Response) {
    const userId = req.user?.id as number
    await prisma.watchListSeries.delete({
        where: {
            userId_seriesId: {
                userId,
                seriesId: req.params.seriesId
            }
        }
    })
    res.sendStatus(200)
}