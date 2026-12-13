import type { Request } from "express"
import multer from "multer"
import FileError from "../utils/FileError.ts"

export const multerProfilePicture = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 1_000_000, // 1mb
        files: 1,
    },
    fileFilter: (req: Request, file, done) => {
        if (req.user?.isGuest == true)
            done(new FileError("Guests cannot upload profile pictures", 403))

        // sync with handleMulterError & EditProfileDialog.tsx info-text
        const validFile = /webp|avif|jpg|jpeg|png|gif/.test(file.mimetype)
        if (!validFile)
            done(new Error("INVALID_FILE_TYPE"))
        else
            done(null, true)
    }
}).single("profilePicture")