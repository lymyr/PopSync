import { body, param, query } from "express-validator"
import { prisma } from "../../lib/prisma.ts"
import Validation from "./Validation.ts"
import type { Request } from "express"

export interface Register {
    username: string,
    password: string,
    confirmPassword: string
}

export interface SearchQuery {
    username: string;
    lastId?: number;
    watchGroupFilter?: number;
}

export class UserValidation extends Validation {
    static username = () => body("username")
        .notEmpty().withMessage("please input a username")
        .not().matches(/[-_.]{2,}/g).withMessage("hypens (-), underscores (_), and periods (.) should not be next to each other")
        .not().matches(/^[-_.]|[-_.]$/g).withMessage("usernames should not start or end with hypens (-), underscores (_), and periods (.)")
        .isAlphanumeric(undefined, { ignore: '_-.' }).withMessage("username can only contain alphanumeric values, hypens (-), underscores (_), and periods (.)")
        .custom((val: string) => val.length >= 6 ? (val.toLowerCase().slice(0, 7) == "guest-" ? false : true) : true).withMessage("you are not allowed to use 'guest-' at the start of your username")

    static password = body("password").notEmpty().withMessage("Please input a password").isString()
        .isStrongPassword({
            minLength: 8,
            minLowercase: 0,
            minUppercase: 0,
            minNumbers: 1,
            minSymbols: 0
        }).withMessage("password must be at least 8 characters long and at least a single number")
    
    static confirmPassword = body("confirmPassword").notEmpty().withMessage("please confirm your password")
        .custom((val, meta) => {
            if (val === meta.req.body.password)
                return true
            return false
        }).withMessage("passwords do not match")

    // todo: add constraint in database once decided on max length
    static description = body("description").isString().isLength({max: 200}).withMessage("description should not exceed 200 characters")

    static userId = () => param("userId").isInt().withMessage("userId must be an integer").toInt()

    static register = [
        this.username()
            .bail()
            .custom(async (username) => {
                const user = await prisma.user.findFirst({ where: { username }})
                if (user)
                    throw new Error("Username already exists")
            }
        ),
        this.password,
        this.confirmPassword
    ]

    private static queryUsername = query("username").notEmpty().withMessage("Please add a username query")
    private static lastId = query("lastId").optional({values: "null"}).exists({values: "null"}).isInt().toInt().bail()
        .custom(async (id, {req}) => {
            const typedReq = req as Request
            const lastUser = await prisma.user.findUnique({
                where: { id }
            })

            if (!lastUser) {
                typedReq.errorStatusCode = 404
                throw new Error("user does not exist")
            }
    })
    private static watchGroupFilter = query("watchGroupFilter").optional({values: "null"}).isInt().toInt()
    static searchUser = [this.queryUsername, this.lastId, this.watchGroupFilter]
}