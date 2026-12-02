import { Router } from "express";
import WatchListValidation from "../../../middleware/validation/WatchListValidation.ts";
import {throwerHelper} from "../../../middleware/validation/Validation.ts";
import { addToMovieWatchList, addToSeriesWatchList, deleteMovieWatchList, deleteSeriesWatchList, getWatchList, updateMovieWatchList, updateSeriesWatchList } from "../../controllers/watchlistController.ts";

const watchlistRouter = Router({mergeParams: true})

watchlistRouter.get("/", 
    WatchListValidation.canAccess,
    WatchListValidation.comparisonPagination,
    throwerHelper,
    getWatchList
)

watchlistRouter.post("/movies",
    WatchListValidation.moviePayload,
    throwerHelper,
    addToMovieWatchList
)

watchlistRouter.put("/movies/:movieId",
    [
        ...WatchListValidation.payload,
        WatchListValidation.movieId()
    ],
    throwerHelper,
    updateMovieWatchList
)

watchlistRouter.delete("/movies/:movieId",
    [
        WatchListValidation.isOwner,
        WatchListValidation.movieId()
    ],
    throwerHelper,
    deleteMovieWatchList
)

watchlistRouter.post("/series",
    WatchListValidation.seriesPayload,
    throwerHelper,
    addToSeriesWatchList
)

watchlistRouter.put("/series/:seriesId",
    [
        ...WatchListValidation.payload,
        WatchListValidation.seriesId()
    ],
    throwerHelper,
    updateSeriesWatchList
)

watchlistRouter.delete("/series/:seriesId",
    [
        WatchListValidation.isOwner,
        WatchListValidation.seriesId()
    ],
    throwerHelper,
    deleteSeriesWatchList
)

export default watchlistRouter