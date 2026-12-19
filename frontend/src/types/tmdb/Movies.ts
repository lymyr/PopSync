import type { WatchListMovie } from "../watchlist/Watchlist";
import type { MediaCommons } from "./MediaCommons";

export interface Movie extends MediaCommons {
  title: string;
  originalTitle: string;
  releaseDate: string;
  voteAverage: string; 
  runtime: number;
}

// note: different naming convention since this is straight from tmdb
// todo: normalize it in the future
export interface MovieDetails extends Omit<Movie, "voteAverage"> {
  backdropPath: string | null;
  posterPath: string | null;
  budget: number;
  homepage: string | null;
  id: number;
  imdbId: string | null;
  originCountry: string[];
  originalLanguage: string;
  overview: string;
  popularity: number;
  revenue: number;
  status: string;
  tagline: string;
  video: boolean;
  voteAverage: number;
  voteCount: number;
  watchlist: WatchListMovie | null;
}

export type TmdbMovieSearch = Pick<MovieDetails, 
    "backdropPath" | "id" | "title" | 
    "originalTitle" | "overview" | "releaseDate" | 
    "voteAverage" | "voteCount" | "popularity" | 
    "posterPath" | "originalLanguage"
  >