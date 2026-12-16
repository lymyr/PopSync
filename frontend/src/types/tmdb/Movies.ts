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
export interface MovieDetails {
  backdrop_path: string | null;
  poster_path: string | null;
  budget: number;
  homepage: string | null;
  id: number;
  imdb_id: string | null;
  origin_country: string[];
  original_language: string;
  original_title: string;
  overview: string;
  popularity: number;
  release_date: string;
  revenue: number;
  runtime: number;
  status: string;
  tagline: string;
  title: string;
  video: boolean;
  vote_average: number;
  vote_count: number;
  watchlist: WatchListMovie | null;
}

export type TmdbMovieSearch = Pick<MovieDetails, 
    "backdrop_path" | "id" | "title" | 
    "original_title" | "overview" | "release_date" | 
    "vote_average" | "vote_count" | "popularity" | 
    "poster_path" | "original_language"
  >