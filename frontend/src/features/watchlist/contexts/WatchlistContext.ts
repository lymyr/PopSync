import { createContext } from "react";
import type { WatchListMovie, WatchlistSeries } from "../../../types/watchlist/Watchlist";

export default createContext<WatchlistSeries | WatchListMovie | null>(null)