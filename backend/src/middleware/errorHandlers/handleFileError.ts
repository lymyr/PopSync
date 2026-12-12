import { MulterError } from "multer";
import type { Request, Response, NextFunction } from "express";
import FileError from "../../utils/FileError.ts";

export default function handleMulterError(err: Error | MulterError, _req: Request, res: Response, _next: NextFunction) {
    if (err instanceof MulterError) {
        const fileError = new FileError(err.message)
        switch (err.code) {
            case "LIMIT_FILE_SIZE":
                fileError.message = "File should be 1MB at most"
        }
        return res.status(fileError.status).json(fileError.payload)
    }
    else if (err.message == "INVALID_FILE_TYPE") {
        // sync with multer.ts uploadProfilePicture() fileFilter
        const fileError = new FileError("Uploaded files are limited to .webp, .avif, .jpg, .jpeg, .png, and .gif")
        return res.status(fileError.status).json(fileError.payload)
    }
    else if (err instanceof FileError)
        return res.status(err.status).json(err.payload)

    throw err
}