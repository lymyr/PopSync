import type { UserSearchResult } from "../../../pages/search/components/UserResults";
import type { User } from "../../auth/contexts/UserContext";
import authFetch from "../../auth/utils/authFetch";

export default async function fetchSearchUser(
    searchParams: URLSearchParams,
    setUser: React.Dispatch<React.SetStateAction<User | null>>, 
    opts?: RequestInit
) {
    if (searchParams.get("username") === null)
        throw new Error("searchParams username can't be null")
    const res = await authFetch(`/v1/users?${searchParams.toString()}`, setUser, {...opts})
    if (res.ok) {
        const data = (await res.json() as {data: UserSearchResult[]}).data
        return {
            data,
            // match this with 'take' within userController
            canFetch: data.length < 10 ? false : true
        }
    }
}