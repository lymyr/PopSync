import { createContext } from "react";

export interface WatchGroup {
    name: string;
    id: number;
}

interface Context {
    watchGroups: WatchGroup[]
    setWatchGroups: React.Dispatch<React.SetStateAction<WatchGroup[]>>
}

export default createContext<Context | null>(null)