import multer from "multer"

export const multerProfilePicture = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 1_000_000, // 1mb
        files: 1,
    },
    fileFilter: (_req, file, done) => {
        // sync with handleMulterError & EditProfileDialog.tsx info-text
        const validFile = /webp|avif|jpg|jpeg|png|gif/.test(file.mimetype)
        if (!validFile)
            done(new Error("INVALID_FILE_TYPE"))
        else
            done(null, true)
    }
}).single("profilePicture")