import { Router } from "express";
import isAuth from "../../middleware/auth/isAuth.ts";
import WatchgroupValidation from "../../middleware/validation/WatchgroupValidation.ts";
import { throwerHelper } from "../../middleware/validation/Validation.ts";
import leaveWatchgroup, { acceptWatchgroupInvite, addMovieToWatchgroup, addSeriesToWatchgroup, addUserToWatchgroup, createWatchgroup, deleteUserFromWatchgroup, getWatchGroupDetails, getWatchGroupMedia, getWatchGroupMembers, getWatchGroupMovieDetails, getWatchGroups, getWatchGroupSeriesDetails, promoteUserToAdmin, rejectWatchgroupInvite, removeMovieFromWatchgroup, removeSeriesFromWatchgroup, updateGroupName, updateMovieFromWatchGroup, updateSeriesFromWatchGroup } from "../controllers/watchgroupController.ts";
import handlePrismaError from "../../middleware/errorHandlers/handlePrismaError.ts";
import { param, query } from "express-validator";
import WatchListValidation from "../../middleware/validation/WatchListValidation.ts";

const watchgroupRouter = Router()
watchgroupRouter.use(isAuth)

watchgroupRouter.post("/",
    WatchgroupValidation.members,
    WatchgroupValidation.name,
    throwerHelper,
    createWatchgroup
)

watchgroupRouter.get("/",
    [
        WatchgroupValidation.lastId,
        WatchgroupValidation.type
    ],
    throwerHelper,
    getWatchGroups
)

watchgroupRouter.get("/:id",
    WatchgroupValidation.isMember(),
    throwerHelper,
    getWatchGroupDetails
)

watchgroupRouter.get("/:id/users",
    WatchgroupValidation.id(),
    WatchgroupValidation.isMember(),
    query("lastUserId").if(id => id !== undefined).isInt(),
    throwerHelper,
    getWatchGroupMembers
)

watchgroupRouter.get("/:id/media-list",
    WatchgroupValidation.isMember(),
    WatchgroupValidation.queryParams,
    throwerHelper,
    getWatchGroupMedia
)

watchgroupRouter.get("/:id/media-list/movies", 
    WatchgroupValidation.isMember(),
    WatchgroupValidation.queryParams,
    throwerHelper,
    getWatchGroupMedia
)

watchgroupRouter.get("/:id/media-list/series", 
    WatchgroupValidation.isMember(),
    WatchgroupValidation.queryParams,
    throwerHelper,
    getWatchGroupMedia
)

watchgroupRouter.get("/:id/media-list/movies/:movieId", 
    WatchgroupValidation.isMember(),
    param("movieId").isInt().toInt(),
    query("lastUserId").if(id => id !== undefined).isInt(),
    throwerHelper,
    getWatchGroupMovieDetails
)

watchgroupRouter.get("/:id/media-list/series/:seriesId", 
    WatchgroupValidation.isMember(),
    param("seriesId").isInt().toInt(),
    query("lastUserId").if(id => id !== undefined).isInt(),
    throwerHelper,
    getWatchGroupSeriesDetails
)

watchgroupRouter.put("/:id/invite",
    WatchgroupValidation.id(),
    acceptWatchgroupInvite
)

watchgroupRouter.delete("/:id/invite",
    WatchgroupValidation.id(),
    rejectWatchgroupInvite
)

watchgroupRouter.post("/:id/users",
    WatchgroupValidation.members,
    WatchgroupValidation.isAdmin,
    throwerHelper,
    addUserToWatchgroup
)

watchgroupRouter.delete("/:id", 
    WatchgroupValidation.id(),
    throwerHelper,
    leaveWatchgroup
)

watchgroupRouter.put("/:id",
    WatchgroupValidation.isAdmin,
    WatchgroupValidation.name,
    throwerHelper,
    updateGroupName
)

watchgroupRouter.delete("/:id/users/:userId",
    WatchgroupValidation.isAdmin,
    WatchgroupValidation.validRemoveUser,
    throwerHelper,
    deleteUserFromWatchgroup
)

watchgroupRouter.put("/:id/users/:userId",
    WatchgroupValidation.isAdmin,
    WatchgroupValidation.targetUserId(),
    throwerHelper,
    promoteUserToAdmin
)

watchgroupRouter.post("/:id/movies",
    WatchgroupValidation.isAdmin,
    throwerHelper,
    addMovieToWatchgroup,
    handlePrismaError
)

watchgroupRouter.post("/:id/series",
    WatchgroupValidation.isAdmin,
    throwerHelper,
    addSeriesToWatchgroup,
    handlePrismaError
)

watchgroupRouter.delete("/:id/movies/:movieId",
    WatchgroupValidation.isAdmin,
    WatchgroupValidation.movieId(),
    throwerHelper,
    removeMovieFromWatchgroup
)

watchgroupRouter.delete("/:id/series/:seriesId",
    WatchgroupValidation.isAdmin,
    WatchgroupValidation.seriesId(),
    throwerHelper,
    removeSeriesFromWatchgroup
)

watchgroupRouter.put("/:id/movies/:movieId",
    WatchgroupValidation.isAdmin,
    WatchgroupValidation.movieId(),
    WatchListValidation.status(),
    throwerHelper,
    updateMovieFromWatchGroup
)

watchgroupRouter.put("/:id/series/:seriesId",
    WatchgroupValidation.isAdmin,
    WatchgroupValidation.seriesId(),
    WatchListValidation.status(),
    throwerHelper,
    updateSeriesFromWatchGroup
)

export default watchgroupRouter