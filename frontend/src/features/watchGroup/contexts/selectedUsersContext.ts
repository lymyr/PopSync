import { createContext } from "react"
import type { User } from "../../auth/contexts/UserContext"

export interface SelectedUsersContextType {
    selectedUsers: Omit<User, "description">[]
    setSelectedUsers: React.Dispatch<React.SetStateAction<Omit<User, "description">[]>>
}

export default createContext<SelectedUsersContextType | null>(null)