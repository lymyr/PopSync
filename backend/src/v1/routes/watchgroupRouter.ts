import { Router } from "express";
import isAuth from "../../middleware/auth/isAuth.ts";
import WatchgroupValidation from "../../middleware/validation/WatchgroupValidation.ts";
import { throwerHelper } from "../../middleware/validation/Validation.ts";
import leaveWatchgroup, { acceptWatchgroupInvite, addMovieToWatchgroup, addSeriesToWatchgroup, addUserToWatchgroup, compareMedia, createWatchgroup, deleteUserFromWatchgroup, getWatchGroupDetails, getWatchGroupMembers, getWatchGroups, promoteUserToAdmin, rejectWatchgroupInvite, removeMovieFromWatchgroup, removeSeriesFromWatchgroup } from "../controllers/watchgroupController.ts";
import WatchListValidation from "../../middleware/validation/WatchListValidation.ts";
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
    WatchgroupValidation.isMember(),
    throwerHelper,
    getWatchGroupMembers
)

watchgroupRouter.get("/:id/media",
    WatchgroupValidation.isMember(),
    WatchListValidation.comparisonPagination,
    throwerHelper,
    compareMedia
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