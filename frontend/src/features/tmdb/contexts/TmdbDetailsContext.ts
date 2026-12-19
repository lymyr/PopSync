import { createContext } from "react";
import type { MovieDetails } from "../../../types/tmdb/Movies";
import type { SeriesDetails } from "../../../types/tmdb/Series";

type Context = [
    MovieDetails | SeriesDetails | null,
    React.Dispatch<React.SetStateAction<MovieDetails | SeriesDetails | null>>
]

export default createContext<Context | null>(null)