import { useContext } from "react";
import removeNullType from "../../generic/utils/removeNullType";
import watchGroupListContext from "../contexts/watchGroupListContext";

export default function useContextWatchGroupList() {
    return removeNullType(useContext(watchGroupListContext))
}