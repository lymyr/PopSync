import type { Request, Response, NextFunction } from "express";

interface PrismaError extends Error {
    code?: string;
}

export default function handlePrismaError<Req>(err: PrismaError, _req: Request<Req>, res: Response, _next: NextFunction) {
    if (err.code == "P2002") {
        return res.status(400).json({
            error: "Resource already exists",
            code: err.code
        })
    }

    throw err
}