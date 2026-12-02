import type { User } from "../../auth/contexts/UserContext";
import authFetch from "../../auth/utils/authFetch";

export default async function handleRemoveWatchlist(
    type: "series" | "movie",
    id: number,
    user: User,
    setUser: React.Dispatch<React.SetStateAction<User | null>>
): Promise<undefined | string> {
    try {
        const res = await authFetch(
            `/v1/users/${user.id}/watchlist/${type == "movie" ? "movies" : type}/${id}`, 
            setUser, 
            {method: "delete"}
        )
        if (!res.ok)
            throw new Error("something went wrong")
    }
    catch(e) {
        if (e instanceof Error)
            return e.message
        return "something went wrong"
    }
}