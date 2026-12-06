import { useContext } from "react";
import removeNullType from "../../generic/utils/removeNullType";
import UserContext from "../contexts/UserContext";

export default function useContextUser() {
    return removeNullType(useContext(UserContext))
}