export type PfpPathMetaType = 
    {
        type: "cloudinary",
        publicId: string
    } | 
    {
        type: "gravatar"
    } 

export default function getPfpPathMeta(pfpPath: string): PfpPathMetaType {
    const url = URL.parse(pfpPath)
    if (!url?.host)
        throw new Error("url/host not found")

    if (/cloudinary/.test(url.host)) {
        const arrUrl = url.pathname.split("/").at(-1)?.split(".") as string[]
        return {
            type: "cloudinary",
            publicId: arrUrl.slice(0, arrUrl.length -1).join(".") as string
        }
    }
    else if (/gravatar/.test(url.host))
        return {
            type: "gravatar"
        }
    throw new Error(`unknown pfpPath: ${pfpPath}`)
}