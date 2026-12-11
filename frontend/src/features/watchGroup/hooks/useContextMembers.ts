import { useContext } from "react";
import removeNullType from "../../generic/utils/removeNullType";
import MembersContext from "../contexts/MembersContext";

export default function useContextMembers() {
    return removeNullType(useContext(MembersContext))
}