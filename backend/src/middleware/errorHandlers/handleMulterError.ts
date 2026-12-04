import { MulterError } from "multer";
import type { Request, Response, NextFunction } from "express";

export default function handleMulterError(err: Error | MulterError, req: Request, res: Response, _next: NextFunction) {
    if (err instanceof MulterError) {
        switch (err.code) {
            case "LIMIT_FILE_SIZE":
                return res.status(400).json({
                    fileError: "File should be 1MB at most"
                })
            default:
                throw err
        }
    }
    else if (err.message == "INVALID_FILE_TYPE")
        return res.status(400).json({
            // sync with multer.ts uploadProfilePicture() fileFilter
            fileError: "Uploaded files are limited to .webp, .avif, .jpg, .jpeg, .png, and .gif"
        })
    
    throw err
}