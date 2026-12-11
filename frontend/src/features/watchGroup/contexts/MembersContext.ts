import { createContext } from "react"
import type {Member} from "./MemberContext"

export interface MembersStateContextType {
    members: Member[]
    setMembers: React.Dispatch<React.SetStateAction<Member[]>>
}

export default createContext<MembersStateContextType | null>(null)