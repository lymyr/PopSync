import type { WatchlistSeries } from "../watchlist/Watchlist";
import type { MediaCommons } from "./MediaCommons";

export interface Series extends MediaCommons {
  name: string;
  originalName: string;
  firstAirDate: string;
  seasons: Season[];
  inProduction: boolean;
  lastAirDate: string | null;
}

// chatGpt'd
interface Season {
  air_date: string | null;
  episode_count: number;
  id: number;
  name: string;
  overview: string;
  poster_path: string | null;
  season_number: number;
  vote_average: number;
}

// note: different naming convention since this is straight from tmdb
// todo: normalize it in the future
export interface SeriesDetails {
  backdrop_path: string | null;
  episode_run_time: number[];
  first_air_date: string;
  homepage: string;
  id: number;
  in_production: boolean;
  languages: string[];
  last_air_date: string | null;
  name: string;
  number_of_episodes: number;
  number_of_seasons: number;
  origin_country: string[];
  original_language: string;
  original_name: string;
  overview: string;
  popularity: number;
  poster_path: string | null;
  seasons: Season[];
  status: string;
  tagline: string;
  vote_average: number;
  vote_count: number;
  watchlist: WatchlistSeries | null;
}

export type TmdbSeriesSearch = Pick<SeriesDetails,
  "id" | "poster_path" | "backdrop_path" | 
  "name" | "original_name" | "overview" |
  "popularity" | "first_air_date" | "vote_average" |
  "vote_count"
  >