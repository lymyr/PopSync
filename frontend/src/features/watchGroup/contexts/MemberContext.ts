import { createContext } from "react"

export interface Member {
    id: number;
    username: string;
    pfpPath: string;
    isAdmin: boolean;
    accepted: boolean;
}

export interface MemberStateContextType {
    member: Member | null
    setMember: React.Dispatch<React.SetStateAction<Member | null>>
}

export default createContext<MemberStateContextType | null>(null)