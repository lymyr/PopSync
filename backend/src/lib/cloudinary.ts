import {v2 as cloudinary, type UploadApiErrorResponse, type UploadApiOptions, type UploadApiResponse} from "cloudinary"
import type { PfpPathMetaType } from "../utils/getPfpPathMeta.ts";
import { prisma } from "./prisma.ts";
process.loadEnvFile()

export async function cloudinaryUploadProfile(fileBuffer: Buffer, prevPublicId?: string): Promise<UploadApiErrorResponse | UploadApiResponse | undefined> {
    const cloudinaryOpts: UploadApiOptions = prevPublicId ? 
        {
            asset_folder: "popsync/pfp",
            resource_type: "image",
            public_id: prevPublicId
        } : 
        {
            asset_folder: "popsync/pfp",
            resource_type: "image",
        }
    
    return new Promise((resolve, reject) => {
        cloudinary.uploader.upload_stream(
        cloudinaryOpts,
        (error, uploadResult) => {
            if (error) {
                return reject(error);
            }
            return resolve(uploadResult);
        })
        .end(fileBuffer);
    })
}

// todo: make delete_cloudinary_task table
export async function cloudinaryDeleteProfile(meta: PfpPathMetaType) {
    if (meta.type == "cloudinary") {
        const res = await cloudinary.uploader.destroy(meta.publicId) as {result: "ok"} | any
        if (res?.result == "ok")
            return { success: true }
        
        await prisma.cloudinaryDeleteTask.create({data: {publicId: meta.publicId}})
        return {
            success: false,
            message: "something went wrong with cloudinary"
        }
    }
    else 
        return {
            success: false,
            message: "current profile isn't using Cloudinary"
        }
}