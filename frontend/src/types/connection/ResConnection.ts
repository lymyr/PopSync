import type { Connection } from "./Connection";

export interface ResConnection extends Omit<Connection, "dateAdded" | "dateUpdated"> {
    dateAdded: string;
    dateUpdated: string;
}