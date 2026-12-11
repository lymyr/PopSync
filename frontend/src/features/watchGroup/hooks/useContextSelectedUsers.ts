import removeNullType from "../../generic/utils/removeNullType";
import { useContext } from "react";
import SelectedUsersContext from "../contexts/SelectedUsersContext";

export default function useContextSelectedUsers() {
    return removeNullType(useContext(SelectedUsersContext))
}