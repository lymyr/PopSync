import type { Request, Response } from "express";
import { prisma } from "../../lib/prisma.ts";
import type { BodyPayload } from "../../middleware/validation/WatchListValidation.ts";
import compareWatchlist from "../../services/watchlist/compareWatchlist.ts";

export async function getWatchList(req: Request<{userId: number}, {}, {}, {search: string | undefined}>, res: Response) {
    const data = await compareWatchlist(req.user?.id as number, {validatedUserIds: [req.params.userId]}, {
        lastMovie: req.lastMovie,
        lastSeries: req.lastSeries,
        search: req.query.search
    })
    res.json({ data })
}

export async function addToMovieWatchList(req: Request<{}, {}, BodyPayload>, res: Response) {
    const userId = req.user?.id as number
    await prisma.watchListMovie.create({
        data: {
            userId,
            movieId: req.body.id,
            hasWatched: req.body.hasWatched,
            rating: req.body.rating
        }
    })
    res.sendStatus(201)
}

export async function updateMovieWatchList(req: Request<{movieId: number}, {}, Omit<BodyPayload, "id">>, res: Response) {
    const userId = req.user?.id as number
    await prisma.watchListMovie.update({
        where: {
            userId_movieId: {
                userId,
                movieId: req.params.movieId
            }
        },
        data: {
            hasWatched: req.body.hasWatched,
            rating: req.body.rating
        }
    })

    res.sendStatus(200)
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
    await prisma.watchListSeries.create({
        data: {
            userId,
            seriesId: req.body.id,
            hasWatched: req.body.hasWatched
        }
    })
    res.sendStatus(201)
}


export async function updateSeriesWatchList(req: Request<{seriesId: number}, {}, Omit<BodyPayload, "id">>, res: Response) {
    const userId = req.user?.id as number
    
    await prisma.watchListSeries.update({
        where: {
            userId_seriesId: {
                userId,
                seriesId: req.params.seriesId
            }
        },
        data: {
            hasWatched: req.body.hasWatched,
            rating: req.body.rating
        }
    })

    res.sendStatus(200)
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