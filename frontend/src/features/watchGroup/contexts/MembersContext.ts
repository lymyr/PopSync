import { createContext } from "react"
import type { Member } from "../../../types/watchGroup/Member"

export interface MembersStateContextType {
    members: Member[]
    setMembers: React.Dispatch<React.SetStateAction<Member[]>>
}

export default createContext<MembersStateContextType | null>(null)