import { createContext } from "react";
import type { WatchGroupMovie, WatchGroupSeries } from "../../../types/watchGroup/WatchGroupMedia";

type Context = [
    (WatchGroupMovie | WatchGroupSeries)[],
    React.Dispatch<React.SetStateAction<(WatchGroupMovie | WatchGroupSeries)[]>>
]

export default createContext<Context | null>(null)