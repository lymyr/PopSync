import { createContext } from "react";
import type { WatchGroup } from "../../../types/watchGroup/WatchGroup";

interface Context {
    watchGroups: WatchGroup[]
    setWatchGroups: React.Dispatch<React.SetStateAction<WatchGroup[]>>
}

export default createContext<Context | null>(null)