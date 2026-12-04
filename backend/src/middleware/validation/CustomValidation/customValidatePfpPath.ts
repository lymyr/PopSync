import type { Request, Response, NextFunction } from "express";
import CustomValidation from "./CustomValidation.ts";
import getPfpPathMeta from "../../../utils/getPfpPathMeta.ts";

export default function customValidatePfpPath(req: Request, res: Response, next: NextFunction) {
    const user = req.user
    if (!user)
        throw new Error("user is undefined")
    const meta = getPfpPathMeta(user.pfpPath)
    if (meta.type == "cloudinary")
        return next()

    const validatePfpPath = new CustomValidation("User's pfpPath is not from cloudinary")
    res.status(validatePfpPath.status).json(validatePfpPath.errorPayload)
}