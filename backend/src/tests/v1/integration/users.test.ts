import { describe, test, expect, afterAll, beforeAll, vi, beforeEach, afterEach } from "vitest";
import { prisma } from "../../../lib/prisma.ts";
import request from "supertest"
import app from "../../../app.ts";
import { randomUserGen, testUserGen, type TestUser } from "../../utils/userGeneration.ts";
import generateMockId from "../../utils/generateMockId.ts";
import tmdb from "../../../lib/tmdb.ts";
import TmdbMockPayloads from "../../mocks/TmdbMockPayloads.ts";
import type { Response } from "supertest";
import type { User, WatchGroup, WatchStatus } from "../../../../generated/prisma/client.ts";
import { v2, type UploadApiErrorResponse, type UploadApiResponse } from "cloudinary";
import * as cloudinary from "../../../lib/cloudinary.ts";
import * as getPfpPathMeta from "../../../utils/getPfpPathMeta.ts";
import getGravatar from "../../../utils/getGravatar.ts";
import type { UserCreateInput, WatchGroupUserCreateManyWatchGroupInput } from "../../../../generated/prisma/models.ts";

// moved here since it's bugging out when instantiated within a describe block
const cloudinaryDeleteMock = vi.spyOn(v2.uploader, "destroy")

describe("search users", async () => {
    let loggedUser: TestUser;

    beforeAll(async () => {
        loggedUser = (await testUserGen(1, "a"))[0] as TestUser
        // todo: add lowercase constraint/validation in usernames
        const usernames = [
            "ABC", "CBA", "Ant", "ant324", "bart", "ram", "tart", 
            "cart", "stark", "fart", "part", "larp", "carp", "kars",
            // includes "a" ^
            "zen", "ZeeBruh", "Zuck", "ZeeZow", "zzzz",
            // doesn't have "a"
        ]
        await prisma.user.createManyAndReturn({
            data: usernames.map((u) => {
                return {
                    username: u,
                    password: u,
                    pfpPath: "/pfpPath"
                }
            })
        });
    })

    afterAll(async () => {
        await Promise.all([prisma.user.deleteMany(), prisma.session.deleteMany()])
    })

    async function searchUser(username: string, lastId?: string | undefined, watchGroupFilter?: number) {
        const searchParams = new URLSearchParams({username})
        if (lastId)
            searchParams.append("lastId", lastId)
        if (watchGroupFilter)
            searchParams.append("watchGroupFilter", watchGroupFilter.toString())
        let url = `/v1/users?${searchParams.toString()}`
        return loggedUser.agent.get(url)
    }

    test("returns paginated users", async () => {
        const res = await searchUser("a")
        const res2 = await searchUser("a", res.body.data[res.body.data.length - 1].id)
        expect(res.body.data).toHaveLength(10)
        expect(res2.body.data).toHaveLength(4)
    })

    test("doesn't show the logged user in search", async () => {
        const res = await searchUser("kar")
        const usernames = res.body.data.map((u: {username: string}) => u.username)
        expect(usernames).not.toEqual(expect.arrayContaining([loggedUser.details.username]))
    })

    describe("watch group filter", () => {
        let watchGroup: WatchGroup
        beforeAll(async () => {
            const members = await prisma.user.findMany({where: { username: {in: ["carp", "ant"]}}})
            watchGroup = await prisma.watchGroup.create({
                data: {
                    name: "precreated",
                    users: {
                        createMany: { data: members.map(m => {
                            return {
                                userId: m.id
                            } satisfies WatchGroupUserCreateManyWatchGroupInput 
                        })}
                    }
                }
            })
        })

        afterAll(async () => {
            await prisma.watchGroup.deleteMany()
        })

        test("doesn't return members of a watchGroup", async () => {
            const res = await searchUser("car", undefined, watchGroup.id)
            expect(res.status).toBe(200)
            expect(res.body.data.length).toBeGreaterThan(0)
            expect(res.body.data.map((u: User) => u.username)).toEqual(expect.not.arrayContaining(["carp"]))
        })
    })

    describe("invalid searches", () => {
        test("not logged in", async () => {
            const res = await request(app).post("/v1/users/search?username=a")
            expect(res.status).toBe(401)
        })

        test("blank username", async () => {
            const res = await searchUser("")
            expect(res.status).toBe(400)
        })
        test("lastId not int", async () => {
            const res = await searchUser("a", "string")
            expect(res.status).toBe(400)
        })
        test("user with lastId doesn't exist", async () => {
            const id = generateMockId([0])
            const res = await searchUser("a", id.toString())
            expect(res.status).toBe(404)
        })
    })
})

describe("get user details", () => {
    let currentUser: TestUser
    let otherUser: User
    beforeAll(async () => {
        currentUser = (await testUserGen(1))[0] as TestUser
        otherUser = (await randomUserGen(1))[0] as User
    })

    afterAll(async () => {
        await Promise.all([prisma.user.deleteMany(), prisma.session.deleteMany()])
    })

    afterEach(async () => {
        await prisma.connection.deleteMany()
    })

    test("no connection", async () => {
        const res = await currentUser.agent.get(`/v1/users/${otherUser.id}`)
        expect(res.status).toBe(200)
        expect(res.body.data.id).toBe(otherUser.id)
        expect(res.body.data.connection).toBeFalsy()
    })

    test("pending connection", async () => {
        await prisma.connection.create({
            data: {
                senderId: currentUser.details.id,
                receiverId: otherUser.id
            }
        })
        const res = await currentUser.agent.get(`/v1/users/${otherUser.id}`)
        expect(res.status).toBe(200)
        expect(res.body.data.id).toBe(otherUser.id)
        expect(res.body.data.connection.senderId).toBe(currentUser.details.id)
        expect(res.body.data.connection.receiverId).toBe(otherUser.id)
        expect(res.body.data.connection.status).toBe("pending")
    })
    test("pending connection as receiver", async () => {
        await prisma.connection.create({
            data: {
                senderId: otherUser.id,
                receiverId: currentUser.details.id
            }
        })
        const res = await currentUser.agent.get(`/v1/users/${otherUser.id}`)
        expect(res.status).toBe(200)
        expect(res.body.data.id).toBe(otherUser.id)
        expect(res.body.data.connection.senderId).toBe(otherUser.id)
        expect(res.body.data.connection.receiverId).toBe(currentUser.details.id)
        expect(res.body.data.connection.status).toBe("pending")
    })
    test("accepted connection", async () => {
        await prisma.connection.create({
            data: {
                senderId: otherUser.id,
                receiverId: currentUser.details.id,
                status: "ACCEPTED"
            }
        })
        const res = await currentUser.agent.get(`/v1/users/${otherUser.id}`)
        expect(res.status).toBe(200)
        expect(res.body.data.id).toBe(otherUser.id)
        expect(res.body.data.connection.senderId).toBe(otherUser.id)
        expect(res.body.data.connection.receiverId).toBe(currentUser.details.id)
        expect(res.body.data.connection.status).toBe("accepted")
    })
})

describe("account deletion", () => {
    // NOTE: this will only attempt to delete the file in cloudinary, not guarantee it
    // see other notes in describe("delete profile picture") or in userController.ts
    const cloudinaryDeleteMock = vi.spyOn(v2.uploader, "destroy")

    let undeletedUser: TestUser
    let undeletedReview: Response
    beforeAll(async () => {
        type TypedPayload = {
            id: number
            status: WatchStatus
            rating: string
        }

        cloudinaryDeleteMock.mockResolvedValue({result: "ok"})
        undeletedUser = (await testUserGen(1, "undeleted"))[0] as TestUser
        vi.spyOn(Object.getPrototypeOf(tmdb.movies), "details").mockResolvedValue(TmdbMockPayloads.movieDetails)
        await undeletedUser.agent.get(`/v1/media/movies/${TmdbMockPayloads.movieDetails.id}`)
        await undeletedUser.agent.post(`/v1/users/${undeletedUser.details.id}/watchlist/movies`)
            .send({
                id: TmdbMockPayloads.movieDetails.id,
                status: "IN_PROGRESS",
                rating: "7"
            } satisfies TypedPayload)
        undeletedReview = await undeletedUser.agent.post(`/v1/reviews`).send({
            movieId: TmdbMockPayloads.movieDetails.id,
            seriesId: null,
            content: "undeleted review",
            rating: "7",
            isPublic: true
        })
        await undeletedUser.agent.post(`/v1/reviews/${undeletedReview.body.data.id}/likes`)
        await undeletedUser.agent.post(`/v1/reviews/${undeletedReview.body.data.id}/comments`)
            .send({content: "hello"})
    })

    afterAll(async () => {
        await prisma.$transaction([
            prisma.review.deleteMany(),
            prisma.watchListMovie.deleteMany(),
            prisma.movie.deleteMany()
        ])
        await Promise.all([
            prisma.user.deleteMany(), 
            prisma.session.deleteMany(),
            prisma.series.deleteMany()
        ])
    })

    let user: TestUser
    beforeEach(async () => {
        user = (await testUserGen(1))[0] as TestUser
        await prisma.user.update({
            where: {id: user.details.id}, 
            data: {pfpPath: "https://cloudinary.mock/path/public_id.ext"}
        })
    })

    afterEach(() => {
        cloudinaryDeleteMock.mockClear()
    })

    test("success", async () => {
        await user.agent.delete(`/v1/users`)
        const prismaUser = await prisma.user.findFirst({ where: {id: user.details.id }})
        expect(prismaUser).toBeNull()
        expect(cloudinaryDeleteMock.mock.calls.length).toBe(1)
    })

    test("unauth deletes", async () => {
        const res = await request(app).delete(`/v1/users`)
        expect(res.status).toBe(401)
        expect(cloudinaryDeleteMock.mock.calls.length).toBe(0)
        await prisma.user.delete({where: {id: user.details.id }})
    })

    test("deletes like and decrements likeCount", async () => {
        const likeRes = await user.agent.post(`/v1/reviews/${undeletedReview.body.data.id}/likes`)
        expect(likeRes.status).toBe(201)
        await user.agent.delete(`/v1/users`)
        const updatedReview = await prisma.review.findFirst({where: {id: undeletedReview.body.data.id}})
        expect(updatedReview?.likeCount).toBe(1)
        expect(cloudinaryDeleteMock.mock.calls.length).toBe(1)
    })

    test("soft deletes comment if it has replies and deletes if no reply, decrements commentCount", async () => {
        const commentsRes = await Promise.all([
            user.agent.post(`/v1/reviews/${undeletedReview.body.data.id}/comments`)
                .send({content: "good review"}),
            user.agent.post(`/v1/reviews/${undeletedReview.body.data.id}/comments`)
                .send({content: "no reply"}),
            user.agent.post(`/v1/reviews/${undeletedReview.body.data.id}/comments`)
                .send({content: "another no reply"}),
        ])
        await undeletedUser.agent.post(`/v1/reviews/${undeletedReview.body.data.id}/comments/${commentsRes[0].body.data.id}`)
            .send({content: "thanks"})
        
        await user.agent.delete(`/v1/users`)
        const updatedReview = await prisma.review.findFirst({where: {id: undeletedReview.body.data.id}, include: {comments: true}})
        expect(updatedReview?.commentCount).toBe(2)
        expect(updatedReview?.comments.length).toBe(3)
        await Promise.all([
            prisma.comment.deleteMany(),
            prisma.review.update({ 
                where: {id: undeletedReview.body.data.id },
                data: { commentCount: 0}
            }),
        ])
        expect(cloudinaryDeleteMock.mock.calls.length).toBe(1)
    })
})

describe("guest acount deletion", () => {
    let guests: User[]
    beforeAll(async () => {
        vi.useFakeTimers()
        vi.setSystemTime(new Date(2000, 6, 7))
        vi.setTimerTickMode("interval")

        const cGuests: UserCreateInput[] = []
        for (let i = 0; i < 15; i++) {
            cGuests.push({
                // sequence starts at 1 to make sure it doesnt collide when creating new guest
                username: `pre-created-guest-${i}`,
                password: "guest",
                isGuest: true,
                dateCreated: i % 2 == 0 ?
                    new Date(2000, 6, 5, 23, 55) : // 24 hrs && 55min from current mock date
                    new Date(2000, 6, 6, 0, 55) // 23 hrs & 5min from current mock date
            })
        }
        guests = await prisma.user.createManyAndReturn({ data: cGuests })
    })

    afterAll(async () => {
        vi.useRealTimers()
        await prisma.user.deleteMany()
    })

    // todo: change trigger for delete in the future
    test("deletes old guests on guest sign up", async () => {
        const res = await request(app).post("/v1/users/guests")
        expect(res.status).toBe(201)

        const currentGuests = await prisma.user.findMany({where: {isGuest: true}})
        // based on beforeAll condition
        const oldGuests = guests.filter((_g, i) => i % 2 == 0).map(g => g.id)
        expect(currentGuests.map(u => u.id)).toEqual(expect.not.arrayContaining(oldGuests))
    })
})

/* 
    LIMITATIONS: 
    - doesn't check if getPfpPathMeta has a valid return value, can't accurately test
        overwriting an image via prev public_id
    - doesn't accurately test cloudinary integration return values and errors
    - can't test file size
*/
describe("account update", () => {
    const cloudinaryUploadMock = vi.spyOn(cloudinary, "cloudinaryUploadProfile")
    const cloudinaryDeleteMock = vi.spyOn(cloudinary, "cloudinaryDeleteProfile")
    const getPfpPathMetaMock = vi.spyOn(getPfpPathMeta, "default")
    let user: TestUser

    beforeAll(async () => {
        user = (await testUserGen(1))[0] as TestUser
    })

    afterAll(async () => {
        cloudinaryDeleteMock.mockRestore()
        cloudinaryUploadMock.mockRestore()
        getPfpPathMetaMock.mockRestore()
        await Promise.all([prisma.user.deleteMany(), prisma.session.deleteMany()])
    })

    afterEach(() => {
        cloudinaryDeleteMock.mockClear()
        cloudinaryUploadMock.mockClear()
        getPfpPathMetaMock.mockClear()
    })

    describe("cloudinary success", () => {
        beforeAll(() => {
            const uploadMockPayload: UploadApiResponse = {
                public_id: "",
                version: 0,
                signature: "",
                width: 0,
                height: 0,
                format: "",
                resource_type: "image",
                created_at: "",
                tags: [],
                pages: 0,
                bytes: 0,
                type: "",
                etag: "",
                placeholder: false,
                url: "",
                secure_url: "cloudinary.mock",
                access_mode: "",
                original_filename: "",
                moderation: [],
                access_control: [],
                context: {},
                metadata: {}
            }
            cloudinaryUploadMock.mockImplementation(() => Promise.resolve(uploadMockPayload))
            cloudinaryDeleteMock.mockResolvedValue({success: true})
            getPfpPathMetaMock.mockReturnValue({type: "cloudinary", publicId: "publicIdMock"})
        })

        afterAll(() => {
            cloudinaryDeleteMock.mockReset()
            cloudinaryUploadMock.mockReset()
        })
        
        afterEach(async () => {
            await prisma.user.update({where: {id: user.details.id}, data: {pfpPath: "/path", description: ""}})
        })

        test("update profile with png image", async () => {
            const res = await user.agent.put("/v1/users")
                .field("description", "new")
                .attach("profilePicture", Buffer.alloc(1_000_000), {filename: "fileName", contentType: "image/png"})
            const updatedUser = await prisma.user.findUnique({where: {id: user.details.id}})
            expect(res.status).toBe(200)
            expect(updatedUser?.pfpPath).toBe("cloudinary.mock")
            expect(updatedUser?.description).toBe("new")
        })

        test("update profile with jpg image", async () => {
            const res = await user.agent.put("/v1/users")
                .field("description", "new")
                .attach("profilePicture", Buffer.alloc(1_000_000), {filename: "fileName", contentType: "image/jpg"})
            const updatedUser = await prisma.user.findUnique({where: {id: user.details.id}})
            expect(res.status).toBe(200)
            expect(updatedUser?.pfpPath).toBe("cloudinary.mock")
            expect(updatedUser?.description).toBe("new")
        })

        test("update profile with jpeg image", async () => {
            const res = await user.agent.put("/v1/users")
                .field("description", "new")
                .attach("profilePicture", Buffer.alloc(1_000_000), {filename: "fileName", contentType: "image/jpeg"})
            const updatedUser = await prisma.user.findUnique({where: {id: user.details.id}})
            expect(res.status).toBe(200)
            expect(updatedUser?.pfpPath).toBe("cloudinary.mock")
            expect(updatedUser?.description).toBe("new")
        })

        test("update profile with avif image", async () => {
            const res = await user.agent.put("/v1/users")
                .field("description", "new")
                .attach("profilePicture", Buffer.alloc(1_000_000), {filename: "fileName", contentType: "image/avif"})
            const updatedUser = await prisma.user.findUnique({where: {id: user.details.id}})
            expect(res.status).toBe(200)
            expect(updatedUser?.pfpPath).toBe("cloudinary.mock")
            expect(updatedUser?.description).toBe("new")
        })

        test("update profile with webp image", async () => {
            const res = await user.agent.put("/v1/users")
                .field("description", "new")
                .attach("profilePicture", Buffer.alloc(1_000_000), {filename: "fileName", contentType: "image/webp"})
            const updatedUser = await prisma.user.findUnique({where: {id: user.details.id}})
            expect(res.status).toBe(200)
            expect(updatedUser?.pfpPath).toBe("cloudinary.mock")
            expect(updatedUser?.description).toBe("new")
        })

        test("update profile with gif", async () => {
            const res = await user.agent.put("/v1/users")
                .field("description", "new")
                .attach("profilePicture", Buffer.alloc(1_000_000), {filename: "fileName", contentType: "image/gif"})
            const updatedUser = await prisma.user.findUnique({where: {id: user.details.id}})
            expect(res.status).toBe(200)
            expect(updatedUser?.pfpPath).toBe("cloudinary.mock")
            expect(updatedUser?.description).toBe("new")
        })
    })

    describe("cloudinary fails / invalid inputs", () => {
        beforeAll(() => {
            const uploadMockPayload: UploadApiErrorResponse = {
                message: "errorMock",
                name: "errorMock",
                http_code: 567
            }
            cloudinaryUploadMock.mockImplementation(() => Promise.reject(uploadMockPayload))
            cloudinaryDeleteMock.mockResolvedValue({success: false, message: "errorMock"})
        })

        afterAll(() => {
            cloudinaryDeleteMock.mockReset()
            cloudinaryUploadMock.mockReset()
        })

        afterEach(async () => {
            await prisma.user.update({
                where: {id: user.details.id}, 
                data: {pfpPath: "/path", description: ""}
            })
        })

        test("stop guests from uploading picture", async () => {
            const guestAgent = request.agent(app)
            await guestAgent.post("/v1/users/guests")
            const res = await guestAgent.put("/v1/users")
                .field("description", "new")
                .attach("profilePicture", Buffer.alloc(1_000_001), {filename: "fileName", contentType: "image/png"})
            expect(res.status).toBe(403)
            const res2 = await guestAgent.put("/v1/users")
                .field("description", "new")
            expect(res2.status).toBe(200)
            const updatedGuest = await prisma.user.findMany({where: {isGuest: true}})
            expect(updatedGuest[0]?.description).toBe("new")
        })

        test("file is beyond 1mb", async () => {
            const res = await user.agent.put("/v1/users")
                .field("description", "new")
                .attach("profilePicture", Buffer.alloc(1_000_001), {filename: "fileName", contentType: "image/png"})
            const updatedUser = await prisma.user.findUnique({where: {id: user.details.id}})
            expect(res.status).toBe(400)
            expect(updatedUser?.pfpPath).toBe("/path")
            expect(updatedUser?.description).toBe("")
        })

        test("description is too long", async () => {
            let description = ""
            while (description.length < 201)
                description += "a"
            const res = await user.agent.put("/v1/users")
                .field("description", description)
                .attach("profilePicture", Buffer.alloc(1_000_000), {filename: "fileName", contentType: "image/png"})
            const updatedUser = await prisma.user.findUnique({where: {id: user.details.id}})
            expect(res.status).toBe(400)
            expect(updatedUser?.pfpPath).toBe("/path")
            expect(updatedUser?.description).toBe("")
        })

        test("cloudinary error", async () => {
            const res = await user.agent.put("/v1/users")
                .field("description", "new")
                .attach("profilePicture", Buffer.alloc(1_000_000), {filename: "fileName", contentType: "image/png"})
            const updatedUser = await prisma.user.findUnique({where: {id: user.details.id}})
            expect(res.status).toBe(567)
            expect(/errorMock/.test(res.body.fileError)).toBe(true)
            expect(updatedUser?.pfpPath).toBe("/path")
            expect(updatedUser?.description).toBe("")
        })
    })
})

describe("delete profile picture", () => {
    let user: TestUser

    beforeAll(async () => {
        user = (await testUserGen(1))[0] as TestUser
    })

    afterAll(async () => {
        await Promise.all([prisma.user.deleteMany(), prisma.session.deleteMany()])
    })

    afterEach(() => {
        cloudinaryDeleteMock.mockClear()
    })

    describe("successful cloudinary", () => {
        beforeAll(() => {
            cloudinaryDeleteMock.mockResolvedValue({result: "ok"})
        })

        afterAll(() => {
            cloudinaryDeleteMock.mockReset()
        })

        test("delete profile picture", async () => {
            await prisma.user.update({where: {id: user.details.id}, 
                data: {
                    pfpPath: "https://cloudinary.whut/some/path/public_id.fileExtension", 
                    description: ""
                }
            })
            const res = await user.agent.delete("/v1/users/pfp")
            const updatedUser = await prisma.user.findUnique({where: {id: user.details.id}})
            expect(res.status).toBe(200)
            expect(/gravatar/.test(updatedUser?.pfpPath as string)).toBe(true)
            expect(cloudinaryDeleteMock).toHaveBeenCalled()
        })

        test("pfpPath is not from cloudinary", async () => {
            await prisma.user.update({where: {id: user.details.id}, 
                data: {
                    pfpPath: getGravatar(user.details.username), 
                    description: ""
                }
            })
            const res = await user.agent.delete("/v1/users/pfp")
            expect(res.status).toBe(400)
            expect(cloudinaryDeleteMock).not.toHaveBeenCalled()
        })
    })

    describe("failed cloudinary", () => {
        beforeAll(() => {
            // idk the error shape for destroy
            cloudinaryDeleteMock.mockResolvedValue({result: "not okay?"})
        })

        afterAll(() => {
            cloudinaryDeleteMock.mockReset()
        })

        beforeEach(async () => {
            await prisma.user.update({where: {id: user.details.id}, 
                data: {
                    pfpPath: "https://cloudinary.whut/some/path/public_id.fileExtension", 
                    description: ""
                }
            })
        })

        afterEach(async () => {
            await prisma.cloudinaryDeleteTask.deleteMany()
        })

        test("writes to db after cloudinary error", async () => {
            const res = await user.agent.delete("/v1/users/pfp")
            const updatedUser = await prisma.user.findUnique({where: {id: user.details.id}})
            expect(res.status).toBe(200)
            expect(/gravatar/.test(updatedUser?.pfpPath as string)).toBe(true)
            expect(cloudinaryDeleteMock).toHaveBeenCalled()
            const deleteTask = await prisma.cloudinaryDeleteTask.findMany()
            expect(deleteTask.length).toBe(1)
            expect(deleteTask[0]?.publicId).toBe("public_id") // see beforeEach
        })
    })
})