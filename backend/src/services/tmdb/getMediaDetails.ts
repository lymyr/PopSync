import type { Movie, Series } from "../../../generated/prisma/client.ts";
import tmdb from "../../lib/tmdb.ts";
import toSnakeCase from "../../utils/toSnakeCase.ts";
import mediaSideEffect from "./mediaSideEffect.ts";

export default async function getMediaDetails(type: "movie" | "series", id: number) {
    if (type == "movie") {
        const details = toSnakeCase<Movie>(await tmdb.movies.details(id))
        await mediaSideEffect(details)
        return details
    }
    else {
        const details = toSnakeCase<Series>(await tmdb.tvShows.details(id))
        await mediaSideEffect(details)
        return details
    }
}