import { body, param, query } from "express-validator";
import Validation from "./Validation.ts";
import { prisma } from "../../lib/prisma.ts";
import type { Request } from "express";
import { UserValidation } from "./UserValidation.ts";
import type { WatchStatus } from "../../../generated/prisma/enums.ts";

function isWatchStatus(status: string): boolean {
    switch(status) {
        case "PLANNED" satisfies WatchStatus:
        case "IN_PROGRESS" satisfies WatchStatus:
        case "WATCHED" satisfies WatchStatus:
        case "DROPPED" satisfies WatchStatus:
            return true
        default:
            return false
    }
}

export interface BodyPayload {
    id: number;
    status: WatchStatus;
    rating: number | null;
}

export interface QueryParams {
    search?: string;
    status?: WatchStatus;
    // DO NOT USE LAST MOVIE ID OR LAST SERIES ID. use req.lastMovie or req.lastSeries instead
    // only putting it here for accuracy reasons
    lastMovieId?: number;
    lastSeriesId?: number;
}

export default class WatchListValidation extends Validation {
    static id = () => body("id").exists().withMessage("missing id in payload")
        .isInt().withMessage("id should be an integer").toInt()

    static movieId = () => param("movieId").exists().withMessage("missing movieId in path")
        .isInt().withMessage("id should be an integer").toInt()

    static seriesId = () => param("seriesId").exists().withMessage("missing seriesId in path")
        .isInt().withMessage("id should be an integer").toInt()

    static rating = body("rating").exists({values: "undefined"}).withMessage("missing rating in payload")
        .if(val => val !== null)
        .isFloat({min: 0, max: 10}).withMessage("rating must be a number between 0 and 10").toFloat()

    static movieIdPayload = this.id().bail()
        .custom(async (id, {req}) => {
            const movie = await prisma.movie.findUnique({where: {id}})
            if (!movie) {
                req.errorStatusCode = 404
                throw new Error("movie doesn't exist in popsync db")
            }
        })

    static seriesIdPayload = this.id().bail()
        .custom(async (id, {req}) => {
            const movie = await prisma.series.findUnique({where: {id}})
            if (!movie) {
                req.errorStatusCode = 404
                throw new Error("tv series doesn't exist in popsync db")
            }
        })

    static status = () => body("status").exists().withMessage("missing status in payload").isString().toUpperCase()
        .custom((status: string) => isWatchStatus(status)).withMessage("Invalid status. Expected 'planned', 'in_progress', 'watched', or 'dropped'")

    static statusPayload = this.status().custom((status: WatchStatus, meta) => {
            const req = meta.req as Request
            if (status == "PLANNED" && req.body.rating !== null)
                return false
            return true
        }).withMessage("You cannot set rating if you haven't watched the show (status: Planned)")

    static isOwner = UserValidation.userId().bail().custom((userId, meta) => {
        const req = meta.req as Request
        if (userId !== req.user?.id) {
            req.errorStatusCode = 403
            return false
        }
        return true
    }).withMessage("please do not touch other user's watchlist")

    static canAccess = UserValidation.userId().bail().custom(async (id, meta) => {
        const req = meta.req as Request
        const userId = req.user?.id as number
        if (id === req.user?.id)
            return true
        const connection = await prisma.connection.findFirst({
            where: {
                OR: [
                    {
                        senderId: userId,
                        receiverId: id,
                        status: "ACCEPTED"
                    },
                    {
                        senderId: id,
                        receiverId: userId,
                        status: "ACCEPTED"
                    }
                ]
            }
        })
        if (!connection) {
            req.errorStatusCode = 403
            throw new Error("you do not have access to this user's watchlist")
        }
    })

    static payload = [this.isOwner, this.rating, this.statusPayload]
    static moviePayload = [...this.payload, this.movieIdPayload]
    static seriesPayload = [...this.payload, this.seriesIdPayload]

    private static lastMovieId = query("lastMovieId").if(id => id !== undefined).isInt().withMessage("expected int").toInt()
        .custom(async (id, meta) => {
            const req = meta.req as Request
            const movie = await prisma.movie.findUnique({ where: {id}})
            if(!movie) {
                req.errorStatusCode = 404
                throw new Error("movie not found")
            }
            req.lastMovie = movie
        })
    private static lastSeriesId = query("lastSeriesId").if(id => id !== undefined).isInt().withMessage("expected int").toInt()
        .custom(async (id, meta) => {
            const req = meta.req as Request
            const series = await prisma.series.findUnique({ where: {id}})
            if(!series) {
                req.errorStatusCode = 404
                throw new Error("movie not found")
            }
            req.lastSeries = series
        })
    private static search = query("search").optional({values: "undefined"}).isString().trim()
    private static watchStatus = query("status").optional({values: "undefined"}).toUpperCase()
        .custom(status => isWatchStatus(status)).withMessage("Invalid status. Expected 'planned', 'in_progress', 'watched', or 'dropped'")
    static queryParams = [this.lastMovieId, this.lastSeriesId, this.search, this.watchStatus]
}