import type { User } from "../../features/auth/contexts/UserContext";
import type { ProfileState } from "../../pages/profile/components/ProfileInfo";
import type { CardState } from "./CardState";

export type OriginProps = 
{
    from: "profile";
    profileState: ProfileState;
    setProfileState: React.Dispatch<React.SetStateAction<ProfileState>>;
    user?: User | null
} |
{
    from: "connections";
    userId: number | string;
    cardState: CardState;
    setCardState: React.Dispatch<React.SetStateAction<CardState>>;
}