import { watchStatuses } from "./WatchStatuses"

export default function isValidWatchStatus(watchStatus: string): boolean {
    const watchStatusSet: Set<string> = new Set(watchStatuses)
    return watchStatusSet.has(watchStatus)
}