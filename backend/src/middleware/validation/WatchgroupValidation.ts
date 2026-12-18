import { body, param, query } from "express-validator"
import Validation from "./Validation.ts"
import { prisma } from "../../lib/prisma.ts"
import type { Request } from "express"
import type { WatchStatus } from "../../../generated/prisma/enums.ts";

export interface WatchgroupBodyType {
    name: string;
    members: {
        userId: number;
        isAdmin: boolean;
    }[]
}

export default class WatchgroupValidation extends Validation {
    static lastId = query("lastId").if(val => val !== undefined).isInt()
    static type = query("type").if(val => val !== undefined).isString().custom((val: string) => val.toLowerCase() == "pending").withMessage("expected type to be 'pending'")

    static name = body("name").isString().trim().isLength({min: 1, max: 30}).withMessage("Watch group name must be 1-30 characters")

    static members = body("members").isArray().if(arr => arr.length > 0)
        .custom((memArr: WatchgroupBodyType["members"]) => {
            for (const mem of memArr) {
                if (typeof mem.userId != "number") {
                    throw new Error(`userId: ${mem.userId} is an invalid value. Expected type: number`)
                }
                if (typeof mem.isAdmin != "boolean") {
                    throw new Error(`isAdmin: ${mem.isAdmin} is an invalid value. Expected type: boolean`)
                }
            }
            return true
        })
    
    static id = () => param("id").isInt().withMessage("expected watchgroup id to be int").toInt()

    static isMember = () => this.id().bail()
        .custom(async (id, meta) => {
            const req = meta.req as Request
            const user = await prisma.watchGroupUser.findUnique({
                where: {
                    watchGroupId_userId: {
                        userId: req.user?.id as number,
                        watchGroupId: id
                    }
                }
            })
            if (!user) {
                req.errorStatusCode = 404
                throw new Error("you are not a member of this group or the group doesn't exist")
            }

            if (!user.accepted) {
                req.errorStatusCode = 403
                throw new Error("you haven't accepted the watch group invite")
            }
                
            req.wgUser = user
        })

    static isAdmin = this.isMember().bail()
        .custom((_id, meta) => {
            const req = meta.req as Request
            if (!req.wgUser.isAdmin) {
                req.errorStatusCode = 403
                throw new Error("you are not an admin")
            }
            return true
        })

    static movieId = () => param("movieId").isInt().toInt()
    static seriesId = () => param("seriesId").isInt().toInt()

    static targetUserId = () => param("userId").isInt().withMessage("expected userId to be int").toInt().bail()
        
    static validRemoveUser = this.targetUserId()
        .custom(async (userId, meta) => {
            const req = meta.req as Request<{id: number}>
            const wgUser = await prisma.watchGroupUser.findUnique({
                where: {
                    watchGroupId_userId: {
                        userId: userId,
                        watchGroupId: req.params.id
                    }
                },
                include: { user: true }
            })
            if (!wgUser) {
                req.errorStatusCode = 404;
                throw new Error("User not found")
            }
            if (wgUser.isAdmin && wgUser.accepted) {
                req.errorStatusCode = 403
                throw new Error("You cannot remove other admins")
            }
            req.foundUser = wgUser.user
        })
    
    private static lastMovieId = query("lastMovieId").if(id => id !== undefined).isInt()
    private static lastSeriesId = query("lastSeriesId").if(id => id !== undefined).isInt()
    private static search = query("search").if(s => s !== undefined).isString()
    private static status = query("status").if(s => s !== undefined).isString().toUpperCase()
        .custom(s => {
            switch(s) {
                case "IN_PROGRESS" satisfies WatchStatus:
                case "WATCHED" satisfies WatchStatus:
                case "DROPPED" satisfies WatchStatus:
                case "PLANNED" satisfies WatchStatus:
                    return true
                default:
                    return false
            }
        }).withMessage("Invalid watchStatus. Expected 'in_progress', 'watched', 'dropped', or 'planned'")
    
    static queryParams = [this.lastMovieId, this.lastSeriesId, this.search, this.status]
}