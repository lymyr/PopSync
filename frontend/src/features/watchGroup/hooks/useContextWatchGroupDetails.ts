import { useContext } from "react";
import removeNullType from "../../generic/utils/removeNullType";
import WatchGroupDetailsContext from "../contexts/WatchGroupDetailsContext";

export default function useContextWatchGroupDetails() {
    return removeNullType(useContext(WatchGroupDetailsContext))
}