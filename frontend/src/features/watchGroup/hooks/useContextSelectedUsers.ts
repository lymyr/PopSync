import { useOutletContext } from "react-router";
import type { SelectedUsersContextType } from "../contexts/selectedUsersContext";
import removeNullType from "../../generic/utils/removeNullType";

export default function useContextSelectedUsers() {
    return removeNullType(useOutletContext<SelectedUsersContextType | null>())
}