import { useContext } from "react";
import removeNullType from "../../generic/utils/removeNullType";
import MemberContext from "../contexts/MemberContext";

export default function useContextMember() {
    return removeNullType(useContext(MemberContext))
}