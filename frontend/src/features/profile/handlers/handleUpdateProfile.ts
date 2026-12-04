interface FormData {
    profilePicture: File | null;
    description: string;
}

type Data = {pfpPath: string, description: string}

type UpdateProfileValidationError = 
    {
        fileError: string;
    } |
    {
        validationErrors: {
            description: {
                msg: string
            }
        }
    }
export type ReturnErrorType = {
    type: "error";
    error: UpdateProfileValidationError | string;
}
    
export default async function handleUpdateProfile(formData: FormData)
    : Promise<{ type: "data", data: Data } | ReturnErrorType> {
    const body = new FormData();
    if (formData.profilePicture)
        body.append("profilePicture", formData.profilePicture)
    body.append("description", formData.description)

    try {
        const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/v1/users`, {
            method: "put",
            credentials: "include",
            body
        })

        if (!res.ok) {
            if (res.headers.get("content-type")?.includes("application/json")) {
                const json = await res.json() as UpdateProfileValidationError
                return {type:"error", error: json}
            }
            else 
                return {type:"error", error: "something went wrong" }
        }
        const data = (await res.json() as {data: Data}).data
        return {
            type: "data",
            data
        }
    }
    catch(e) {
        if (e instanceof Error)
            return { type:"error", error: e.message }
        else
            return { type: "error", error: "something went wrong" }
    }
}