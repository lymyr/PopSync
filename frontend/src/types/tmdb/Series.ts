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
export interface SeriesDetails extends Omit<Series, "voteAverage"> {
  episodeRinTime: number[];
  homepage: string;
  languages: string[];
  name: string;
  numberOfEpisodes: number;
  numberOfSeasons: number;
  originCountry: string[];
  originalLanguage: string;
  overview: string;
  popularity: number;
  status: string;
  tagline: string;
  voteAverage: number;
  voteCount: number;
  watchlist: WatchlistSeries | null;
}

export type TmdbSeriesSearch = Pick<SeriesDetails,
  "id" | "posterPath" | "backdropPath" | 
  "name" | "originalName" | "overview" |
  "popularity" | "firstAirDate" | "voteAverage" |
  "voteCount"
  >