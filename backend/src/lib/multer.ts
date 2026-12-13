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

        // sync with EditProfileDialog.tsx info-text
        const validFile = /webp|avif|jpg|jpeg|png|gif/.test(file.mimetype)
        if (!validFile)
            done(new FileError("Uploaded files are limited to .webp, .avif, .jpg, .jpeg, .png, and .gif"))
        else
            done(null, true)
    }
}).single("profilePicture")