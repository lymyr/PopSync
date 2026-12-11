import { Router } from "express";
import isAuth from "../../middleware/auth/isAuth.ts";
import WatchgroupValidation from "../../middleware/validation/WatchgroupValidation.ts";
import { throwerHelper } from "../../middleware/validation/Validation.ts";
import leaveWatchgroup, { acceptWatchgroupInvite, addMovieToWatchgroup, addSeriesToWatchgroup, addUserToWatchgroup, createWatchgroup, deleteUserFromWatchgroup, getWatchGroupDetails, getWatchGroupMedia, getWatchGroupMembers, getWatchGroups, promoteUserToAdmin, rejectWatchgroupInvite, removeMovieFromWatchgroup, removeSeriesFromWatchgroup } from "../controllers/watchgroupController.ts";
import handlePrismaError from "../../middleware/errorHandlers/handlePrismaError.ts";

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
    throwerHelper,
    getWatchGroupMembers
)

watchgroupRouter.get("/:id/media-list",
    WatchgroupValidation.isMember(),
    WatchgroupValidation.queryParams,
    throwerHelper,
    getWatchGroupMedia
)

// watchgroupRouter.get("/:id/media-list/:mediaType",
//     WatchgroupValidation.isMember(),
//     WatchgroupValidation.mediaType,
//     WatchgroupValidation.queryParams,
//     throwerHelper,
//     getWatchGroupMedia
// )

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
    throwerHelper,
    removeMovieFromWatchgroup
)

watchgroupRouter.delete("/:id/series/:seriesId",
    WatchgroupValidation.isAdmin,
    throwerHelper,
    removeSeriesFromWatchgroup
)

export default watchgroupRouter