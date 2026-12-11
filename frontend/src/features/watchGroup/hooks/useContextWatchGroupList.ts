import { useContext } from "react";
import removeNullType from "../../generic/utils/removeNullType";
import watchGroupListContext from "../contexts/WatchGroupListContext";

export default function useContextWatchGroupList() {
    return removeNullType(useContext(watchGroupListContext))
}