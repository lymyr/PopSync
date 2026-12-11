import { createContext } from "react";

export interface WatchGroupDetailsContextType {
    id: number;
    name: string;
    isAdmin: boolean;
}

interface Context {
    setWatchGroup: React.Dispatch<React.SetStateAction<WatchGroupDetailsContextType | null>>
    watchGroup: WatchGroupDetailsContextType
}

export default createContext<Context | null>(null)