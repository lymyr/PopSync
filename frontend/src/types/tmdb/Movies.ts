import type { WatchListMovie } from "../watchlist/Watchlist";

export interface Movie {
  id: number;
  title: string;
  originalTitle: string;
  overview: string;
  posterPath: string;
  backdropPath: string;
  releaseDate: string;
  voteAverage: number | string;
  runtime: number;
}

// note: different naming convention since this is straight from tmdb
// todo: normalize it in the future
export interface MovieDetails {
  backdrop_path: string | null;
  budget: number;
  homepage: string | null;
  id: number;
  imdb_id: string | null;
  origin_country: string[];
  original_language: string;
  original_title: string;
  overview: string;
  popularity: number;
  poster_path: string | null;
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