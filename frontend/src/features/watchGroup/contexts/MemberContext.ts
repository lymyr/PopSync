import { createContext } from "react"
import type { Member } from "../../../types/watchGroup/Member"

export interface MemberStateContextType {
    member: Member | null
    setMember: React.Dispatch<React.SetStateAction<Member | null>>
}

export default createContext<MemberStateContextType | null>(null)