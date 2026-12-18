import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import { randomUserGen, testUserGen, type TestUser } from "../../utils/userGeneration.ts";
import type { Movie, Series, User, WatchGroup, WatchStatus } from "../../../../generated/prisma/client.ts";
import { type JsonValue, type UserCreateManyInput, type WatchGroupMovieCreateManyInput, type WatchGroupSeriesCreateManyInput, type WatchGroupUserCreateManyArgs, type WatchGroupUserCreateManyInput, type WatchListMovieCreateManyInput } from "../../../../generated/prisma/internal/prismaNamespace.ts";
import { prisma } from "../../../lib/prisma.ts";
import TmdbMockPayloads from "../../mocks/TmdbMockPayloads.ts";
import tmdb from "../../../lib/tmdb.ts";
import type { WatchGroupUserWatchlistType } from "../../../services/watchgroup/queryWatchGroupUserMovieWatchlist.ts";

let users: TestUser[]
let series: Series[]
let movies: Movie[]

beforeAll(async () => {
    users = await testUserGen(7)

    interface cSeries extends Omit<Series, "voteAverage"> {
        seasons: NonNullable<JsonValue>
        voteAverage: number
    }

    interface cMovie extends Omit<Movie, "voteAverage"> {
        voteAverage: number
    }

    const seriesArr: cSeries[] = []
    const moviesArr: cMovie[] = []
    for (let i = 0; i < 25; i++) {
        seriesArr.push({
            id: i,
            name: `series ${999 - i}`,
            originalName: `series ${999 - i} original`,
            overview: `series ${999 - i} overview`,
            posterPath: "",
            backdropPath: "",
            firstAirDate: "",
            voteAverage: 5.67,
            status: "",
            seasons: "",
            lastAirDate: null,
            inProduction: false
        })

        moviesArr.push({
            id: i,
            title: `movie ${i}`,
            originalTitle: `movie ${i} original`,
            overview: `movie ${i} overview`,
            posterPath: "",
            backdropPath: "",
            releaseDate: "",
            voteAverage: 6.7,
            runtime: 0,
            status: ""
        })
    }

    [movies, series] = await Promise.all([
        prisma.movie.createManyAndReturn({data: moviesArr}),
        prisma.series.createManyAndReturn({data: seriesArr})
    ])

    const currentUserId = users[0]?.details.id as number
    const friendId = users[1]?.details.id as number
    const pendingId = users[2]?.details.id as number

    interface watchlist {
        userId: number;
        status: WatchStatus;
        rating: number;
    }

    interface wlMovie extends watchlist { movieId: number; }
    const watchlistMovieTasks: wlMovie[] = []
    movies.forEach((movie, mI) => {
        users.forEach((user, uI) => {
            // BOOKMARK CHECKS
            // 2nd user, first 3 movies are not in their watchlist
            if (!(uI == 1 && mI < 3))
                watchlistMovieTasks.push({
                    userId: user.details.id,
                    movieId: movie.id,
                    status: "IN_PROGRESS",
                    rating: uI+1,
                })
        })
    })
    interface wlSeries extends watchlist { seriesId: number }
    const watchlistSeriesTask: wlSeries[] = []
    series.forEach((series, sI) => {
        users.forEach((user, uI) => {
            // 2nd user, first 3 series are not in their watchlist
            if (!(uI == 1 && sI < 3))
                watchlistSeriesTask.push({
                    userId: user.details.id,
                    seriesId: series.id,
                    status: "WATCHED",
                    rating: uI+1,
                })
        })
    })

    await Promise.all([
        prisma.connection.createMany({ data: [
            {
                senderId: currentUserId,
                receiverId: friendId,
                status: "ACCEPTED"
            },
            {
                senderId: currentUserId,
                receiverId: pendingId,
                status: "PENDING"
            },
        ]}),

        prisma.watchListMovie.createMany({ data: watchlistMovieTasks }),
        prisma.watchListSeries.createMany({ data: watchlistSeriesTask }),
    ])
})

afterAll(async () => {
    await prisma.user.deleteMany()
    await Promise.all([
        prisma.movie.deleteMany(),
        prisma.series.deleteMany()
    ])
})

describe("watchgroup creation", () => {
    afterEach(async () => {
        await prisma.watchGroupUser.deleteMany()
        await prisma.watchGroup.deleteMany()
    })

    test("watchgroup request", async () => {
        const watchgroup = await prisma.watchGroup.create({
            data: { 
                name: "wg",
                users: {
                    create: {
                        userId: users[0]?.details.id as number,
                        accepted: true
                    }
                }
            }
        })

        const invitedUsers = users.filter((_u, i) => i != 0)
        await prisma.watchGroupUser.createMany({
            data: invitedUsers
                .map(u => {
                    return {
                        userId: u.details.id,
                        watchGroupId: watchgroup.id,
                        accepted: false
                    }
                })
        })

        const acceptRes = await Promise.all([
            ...invitedUsers.filter((_u, i) => i != invitedUsers.length-1)
            .map(u => u.agent.put(`/v1/watchgroups/${watchgroup.id}/invite`)),
            invitedUsers[invitedUsers.length-1]?.agent.delete(`/v1/watchgroups/${watchgroup.id}/invite`)
        ])
        acceptRes.forEach((r) => expect(r?.status).toBe(200))

        const updatedMembers = await prisma.watchGroupUser.findMany()
        updatedMembers.forEach((m) => {
            expect(m.accepted).toBe(true)
            expect(m.userId).not.toBe(invitedUsers[invitedUsers.length-1]?.details.id)
        })
    })

    test("creates watchgroup with name", async () => {
        const res = await users[0]?.agent.post("/v1/watchgroups")
            .send({
                members: users.filter(u => u.details.id != users[0]?.details.id).map((u, i) => {
                    return {
                        userId: u.details.id,
                        isAdmin: i == 1 ? true : false
                    }
                }),
                name: "wg"
            })
        expect(res?.status).toBe(201)
        expect(res?.body.data.name).toBe("wg")

        const [creator, members] = await Promise.all([
            prisma.watchGroupUser.findUnique({
                where: {
                    watchGroupId_userId: {
                        watchGroupId: res?.body.data.id,
                        userId: users[0]?.details.id as number
                    }
                }
            }),
            prisma.watchGroupUser.findMany({ where: {userId: {not: users[0]?.details.id as number}}})
        ])
        expect(creator).not.toBeNull()
        expect(creator?.accepted).toBe(true)
        expect([users[0]?.details.id, ...members.map(m => m.userId)]).toEqual(expect.arrayContaining(users.map(u => u.details.id)))
        members.forEach(m => {
            expect(m.isAdmin).toBe(m.userId == users[2]?.details.id ? true : false)
            expect(m.accepted).toBe(false)
        })
    })

    test("creates watchgroup without initial name", async () => {
        const res = await users[0]?.agent.post("/v1/watchgroups")
            .send({
                members: [],
                name: ""
            })
        expect(res?.status).toBe(400)
    })
})

describe("watchgroup read and updates", () => {
    let watchgroup: WatchGroup
    beforeAll(async () => {
        const res = await users[0]?.agent.post("/v1/watchgroups")
            .send({
                members: [],
                name: "precreated wg"
            })
        watchgroup = res?.body.data
    })

    afterAll(async () => {
        await prisma.watchGroupUser.deleteMany()
        await prisma.watchGroup.deleteMany()
    })

    describe("get members", () => {
        let members: User[]
        beforeAll(async () => {
            members = await randomUserGen(30)
            const tasks = []

            // members[-1] not part of the group
            // members[25 - length-1] not accepted
            tasks.push(prisma.watchGroupUser.createMany({
                data: members
                    .filter((_u, i) => i < members.length-1)
                    .map((m, i) => {
                        return {
                            watchGroupId: watchgroup.id,
                            userId: m.id,
                            accepted: i < 25 ? true : false
                        } satisfies WatchGroupUserCreateManyInput 
                    })
            }))

            // users[-1] not invited
            // users[1] not accepted
            tasks.push(prisma.watchGroupUser.createMany({
                data: users
                    .filter((_u, i) => i != 0 && i < users.length -1)
                    .map((m, i) => {
                        return {
                            watchGroupId: watchgroup.id,
                            userId: m.details.id,
                            accepted: i != 0 ? true : false
                        } satisfies WatchGroupUserCreateManyInput 
                    })
            }))

            await Promise.all(tasks)
        })

        afterAll(async () => {
            await prisma.watchGroupUser.deleteMany({
                where: { 
                    userId: {
                        in: [
                            ...members.map(m => m.id),
                            ...users.filter((_u, i) => i !== 0).map(u => u.details.id)
                        ]
                    } 
                }
            })
        })

        test("non-member read", async () => {
            const res = await users.at(-1)?.agent.get(`/v1/watchgroups/${watchgroup.id}/users`)
            expect(res?.status).toBe(404)
        })

        test("not accepted read", async () => {
            const res = await users[1]?.agent.get(`/v1/watchgroups/${watchgroup.id}/users`)
            expect(res?.status).toBe(403)
        })

        test("return correct payload shape", async () => {
            const res = await users[0]?.agent.get(`/v1/watchgroups/${watchgroup.id}/users`)
            expect(res?.status).toBe(200)
            expect(res?.body.data.length).toBe(20)

            const data = res?.body.data
            // shape test
            expect(data[0].id).toBeDefined()
            expect(data[0].username).toBeDefined()
            expect(data[0].pfpPath).toBeDefined()
            expect(data[0].isAdmin).toBeDefined()
            expect(data[0].accepted).toBeDefined()
            expect(Object.keys(data[0]).length).toBe(5)
        })

        test("pagination", async () => {
            const res = await users[0]?.agent.get(`/v1/watchgroups/${watchgroup.id}/users`)
            const query = new URLSearchParams({lastUserId: res?.body.data.at(-1).id})
            const paginatedRes = await users[0]?.agent.get(`/v1/watchgroups/${watchgroup.id}/users?${query.toString()}`)
            const wgu = await prisma.watchGroupUser.findMany({where: {watchGroupId: watchgroup.id}, orderBy: {userId: "asc"}})
            // oxlint-disable-next-line no-unsafe-optional-chaining
            expect([...res?.body.data, ...paginatedRes?.body.data].map(u => u.id)).toEqual(wgu.map(u => u.userId))
        })

        test("returns status 400 on bad lastUserId", async () => {
            const params = new URLSearchParams({"lastUserId": "s"})
            const res = await users[0]?.agent.get(`/v1/watchgroups/${watchgroup.id}/users?${params.toString()}`)
            expect(res?.status).toBe(400)
        })
    })

    test("get name and role", async () => {
        const res = await users[0]?.agent.get(`/v1/watchgroups/${watchgroup.id}`)
        expect(res?.status).toBe(200)
        expect(res?.body.data.name).toEqual(watchgroup.name)
        expect(res?.body.data.isAdmin).toBe(true)
        expect(res?.body.data.users).toBeUndefined()
    })

    test("admin adds other users", async () => {
        const res = await users[0]?.agent.post(`/v1/watchgroups/${watchgroup.id}/users`)
            .send({
                members: users.filter(u => u.details.id != users[0]?.details.id).map(u => {
                    return {
                        userId: u.details.id,
                        isAdmin: false
                    }
                })
            })
        expect(res?.status).toBe(201)
        const members = await prisma.watchGroupUser.findMany({where: {userId: {not: users[0]?.details.id as number}}})
        expect(members.length).toBe(users.length-1)
        members.forEach(m => {
            expect(m.accepted).toBe(false)
        })
        await prisma.watchGroupUser.deleteMany({ where: { userId: {not: users[0]?.details.id as number}}})
    })

    describe("update name", () => {
        afterEach(async () => {
            await prisma.watchGroup.update({where: {id: watchgroup.id}, data: {name: "precreated wg"}})
        })

        test("admin updates name", async () => {
            const newName = "new group name"
            const res = await users[0]?.agent.put(`/v1/watchgroups/${watchgroup.id}`)
                .send({name: `    ${newName} `})
            expect(res?.status).toBe(200)
            const updatedWg = await prisma.watchGroup.findUnique({where: {id: watchgroup.id}})
            expect(updatedWg?.name).toBe(newName)
        })

        describe("unauth checks", () => {
            let members: TestUser[]
            beforeAll(async () => {
                members = users.slice(1,3)
                await prisma.watchGroupUser.createMany({
                    data: members.map((m, i) => {
                        return {
                            watchGroupId: watchgroup.id,
                            userId: m.details.id,
                            accepted: i == 0 ? true : false
                        } satisfies WatchGroupUserCreateManyInput
                    })
                })
            })

            afterAll(async () => {
                await prisma.watchGroupUser.deleteMany({
                    where: {
                        watchGroupId: watchgroup.id,
                        userId: {in: members.map(m => m.details.id)}
                    }
                })
            })

            test("member updates name", async () => {
                const res = await members[0]?.agent.put(`/v1/watchgroups/${watchgroup.id}`).send({name: "sheesh"})
                expect(res?.status).toBe(403)
            })

            test("non-member updates name", async () => {
                const res = await members[1]?.agent.put(`/v1/watchgroups/${watchgroup.id}`).send({name: "sheesh"})
                expect(res?.status).toBe(403)
            })
        })
    })

    describe("read watch group list", () => {
        let otherUser: TestUser
        const newTestWgsAmount = 30
        // watchgroup from parent describe + arrlength - 2 allocated to otherUser
        const mainUserWgTotal = 1 + newTestWgsAmount - 2;

        beforeAll(async () => {
            if (users[1] === undefined)
                throw new Error("users[1] is undefined")
            otherUser = users[1]

            const tasks = []

            tasks.push(
                // main watchgroup invites otherUser
                prisma.watchGroupUser.create({ data: {
                    watchGroupId: watchgroup.id,
                    userId: otherUser.details.id,
                    accepted: false
                }})
            )

            // oxlint-disable-next-line unicorn/no-new-array
            const arr = new Array(30).fill(0);
            tasks.push(
                prisma.$transaction(async tx => {
                    const wgs = await tx.watchGroup.createManyAndReturn({
                        data: arr.map(() => { 
                            return { name: "" } 
                        })
                    })
                    await tx.watchGroupUser.createMany({ 
                        data: wgs.map((wg, i) => {
                            return {
                                watchGroupId: wg.id,
                                accepted: true,
                                userId: i < wgs.length - 2 ? 
                                    users[0]?.details.id as number :
                                    otherUser.details.id
                            } satisfies WatchGroupUserCreateManyArgs["data"]
                        }
                    )})
                })
            )
            await Promise.all(tasks)
        })

        afterAll(async () => {
            await prisma.watchGroupUser.delete({ where: {
                watchGroupId_userId: {
                    watchGroupId: watchgroup.id,
                    userId: otherUser.details.id
                }
            }})
            await prisma.watchGroup.deleteMany({ where: {id: {not: watchgroup.id}}})
        })

        test("get all accepted watch group", async () => {
            const resList = await Promise.all([
                users[0]?.agent.get("/v1/watchgroups"),
                otherUser.agent.get("/v1/watchgroups")
            ])
            resList.forEach(r => expect(r?.status).toBe(200))
            expect(resList[0]?.body.data.length).toBe(15)
            expect(resList[1].body.data.length).toBe(2)
            
            // pagination
            const res = await users[0]?.agent.get(`/v1/watchgroups?lastId=${resList[0]?.body.data.at(-1).id}`)
            expect(res?.status).toBe(200)
            expect(res?.body.data.length).toBe(mainUserWgTotal - 15)
        })

        test("get all watch group invites", async () => {
            const mainUserPendingTotal = mainUserWgTotal - 1 // not including watchgroup.id
            await prisma.watchGroupUser.updateMany({ 
                where: { 
                    userId: users[0]?.details.id as number, 
                    watchGroupId: {not: watchgroup.id} 
                },
                data: { accepted: false }
            })

            const resList = await Promise.all([
                users[0]?.agent.get("/v1/watchgroups?type=pending"),
                otherUser.agent.get("/v1/watchgroups?type=pending")
            ])
            resList.forEach(r => expect(r?.status).toBe(200))
            expect(resList[0]?.body.data.length).toBe(15)
            expect(resList[1].body.data.length).toBe(1)
            
            // pagination
            const res = await users[0]?.agent.get(`/v1/watchgroups?lastId=${resList[0]?.body.data.at(-1).id}&type=pending`)
            expect(res?.status).toBe(200)
            expect(res?.body.data.length).toBe(mainUserPendingTotal - 15)

            await prisma.watchGroupUser.updateMany({ 
                where: { 
                    userId: users[0]?.details.id as number, 
                    watchGroupId: {not: watchgroup.id} 
                },
                data: { accepted: true }
            })
        })
    })

    describe("leaving watchgroup", () => {
        afterEach(async () => {
            await Promise.all([
                prisma.watchGroupUser.deleteMany({
                    where: {userId: {
                        not: users[0]?.details.id as number
                    }}
                }),
                prisma.watchGroupUser.create({data: {
                    userId: users[0]?.details.id as number,
                    watchGroupId: watchgroup.id,
                    isAdmin: true,
                    accepted: true
                }})
            ])
        })

        test("if no admin, promotes another member to admin", async () => {
            await prisma.watchGroupUser.create({
                data: {
                    watchGroupId: watchgroup.id,
                    userId: users[1]?.details.id as number,
                    isAdmin: false,
                    accepted: true
                }
            })
            const res = await users[0]?.agent.delete(`/v1/watchgroups/${watchgroup.id}`)
            expect(res?.status).toBe(200)
            const members = await prisma.watchGroupUser.findMany()
            expect(members.length).toBe(1)
            expect(members[0]?.isAdmin).toBe(true)
        })

        test("no promotion if there is a present admin", async () => {
            await prisma.watchGroupUser.createMany({
                data: [
                    {
                        watchGroupId: watchgroup.id,
                        userId: users[1]?.details.id as number,
                        isAdmin: false,
                        accepted: true
                    },
                    {
                        watchGroupId: watchgroup.id,
                        userId: users[2]?.details.id as number,
                        isAdmin: true,
                        accepted: true
                    }
                ]
            })
            const res = await users[0]?.agent.delete(`/v1/watchgroups/${watchgroup.id}`)
            expect(res?.status).toBe(200)
            const members = await prisma.watchGroupUser.findMany({
                where: {watchGroupId: watchgroup.id}, 
                orderBy: {isAdmin: "desc"}
            })
            expect(members.length).toBe(2)
            expect(members[0]?.isAdmin).toBe(true)
            expect(members[0]?.userId).toBe(users[2]?.details.id)
            expect(members[1]?.isAdmin).toBe(false)
            expect(members[1]?.userId).toBe(users[1]?.details.id)
        })

        test("delete watchgroup if no member left", async () => {
            const res = await users[0]?.agent.delete(`/v1/watchgroups/${watchgroup.id}`)
            expect(res?.status).toBe(200)
            const wg = await prisma.watchGroup.findUnique({where: {id: watchgroup.id}})
            expect(wg).toBeFalsy()
            await prisma.watchGroup.create({ data: watchgroup })
        })

        test("delete watchgroup if there are pending invites but no one has accepted", async () => {
            await prisma.watchGroupUser.createMany({
                data: [
                    {
                        watchGroupId: watchgroup.id,
                        userId: users[1]?.details.id as number,
                        isAdmin: false
                    },
                    {
                        watchGroupId: watchgroup.id,
                        userId: users[2]?.details.id as number,
                        isAdmin: true
                    }
                ]
            })
            const res = await users[0]?.agent.delete(`/v1/watchgroups/${watchgroup.id}`)
            expect(res?.status).toBe(200)
            const wg = await prisma.watchGroup.findUnique({where: {id: watchgroup.id}})
            expect(wg).toBeFalsy()
            await prisma.watchGroup.create({ data: watchgroup })
        })
    })

    describe("removing users", () => {
        beforeEach(async () => {
            await prisma.watchGroupUser.createMany({
                data: users.filter(u => u.details.id != users[0]?.details.id).map((u, i) => {
                    return {
                        userId: u.details.id,
                        isAdmin: i == 0 ? true : false,
                        watchGroupId: watchgroup.id,
                        accepted: true
                    }
                })
            })
        })

        afterEach(async () => {
            await prisma.watchGroupUser.deleteMany({where: {userId: {not: users[0]?.details.id as number}}})
        })

        test("admin removes a member", async () => {
            const res = await users[0]?.agent.delete(`/v1/watchgroups/${watchgroup.id}/users/${users[2]?.details.id}`)
            expect(res?.status).toBe(200)
            const user = await prisma.watchGroupUser.findUnique({
                where: {watchGroupId_userId: {
                    userId: users[2]?.details.id as number,
                    watchGroupId: watchgroup.id
                }}
            })
            expect(user).toBeNull()
        })

        test("admin removes another admin", async () => {
            const res = await users[0]?.agent.delete(`/v1/watchgroups/${watchgroup.id}/users/${users[1]?.details.id}`)
            expect(res?.status).toBe(403)
            const user = await prisma.watchGroupUser.findUnique({
                where: {watchGroupId_userId: {
                    userId: users[1]?.details.id as number,
                    watchGroupId: watchgroup.id
                }}
            })
            expect(user).not.toBeNull()
        })

        test("admin removes another admin that has not accepted the invite", async () => {
            await prisma.watchGroupUser.updateMany({
                where: {userId: users[1]?.details.id as number},
                data: {accepted: false}
            })
            const res = await users[0]?.agent.delete(`/v1/watchgroups/${watchgroup.id}/users/${users[1]?.details.id}`)
            expect(res?.status).toBe(200)
            const user = await prisma.watchGroupUser.findUnique({
                where: {watchGroupId_userId: {
                    userId: users[1]?.details.id as number,
                    watchGroupId: watchgroup.id
                }}
            })
            expect(user).toBeNull()
        })
        
        test("member removes a member", async () => {
            const res = await users[2]?.agent.delete(`/v1/watchgroups/${watchgroup.id}/users/${users[3]?.details.id}`)
            expect(res?.status).toBe(403)
            const user = await prisma.watchGroupUser.findUnique({
                where: {watchGroupId_userId: {
                    userId: users[3]?.details.id as number,
                    watchGroupId: watchgroup.id
                }}
            })
            expect(user).not.toBeNull()
        })

        test("member leaves the group", async () => {
            const res = await users[2]?.agent.delete(`/v1/watchgroups/${watchgroup.id}`)
            expect(res?.status).toBe(200)
            const user = await prisma.watchGroupUser.findUnique({
                where: {watchGroupId_userId: {
                    userId: users[2]?.details.id as number,
                    watchGroupId: watchgroup.id
                }}
            })
            expect(user).toBeNull()
        })
    })

    describe("promoting users", () => {
        beforeAll(async () => {
            await prisma.watchGroupUser.create({data: {
                userId: users[1]?.details.id as number,
                watchGroupId: watchgroup.id
            }})
        })
        afterAll(async () => {
            await prisma.watchGroupUser.delete({where: { watchGroupId_userId: {
                userId: users[1]?.details.id as number,
                watchGroupId: watchgroup.id
            }}})
        })

        test("pending admin promotes another member", async () => {
            await prisma.watchGroupUser.updateMany({
                where: { userId: users[0]?.details.id as number },
                data: { accepted: false }
            })

            const res = await users[0]?.agent.put(`/v1/watchgroups/${watchgroup.id}/users/${users[0].details.id}`)
            expect(res?.status).toBe(403)

            await prisma.watchGroupUser.updateMany({
                where: { userId: users[0]?.details.id as number },
                data: { accepted: true }
            })
        })

        test("admin promotes a pending user", async () => {
            const res = await users[0]?.agent.put(`/v1/watchgroups/${watchgroup.id}/users/${users[1]?.details.id}`)
            expect(res?.status).toBe(200)
            const u = await prisma.watchGroupUser.findFirst({where: {userId: users[0]?.details.id as number}})
            expect(u?.isAdmin == true)
        })

        test("admin promotes a member", async () => {
            await prisma.watchGroupUser.updateMany({
                where: { userId: users[1]?.details.id as number },
                data: { accepted: true }
            })
            
            const res = await users[0]?.agent.put(`/v1/watchgroups/${watchgroup.id}/users/${users[1]?.details.id}`)
            expect(res?.status).toBe(200)
            const u = await prisma.watchGroupUser.findFirst({where: {userId: users[0]?.details.id as number}})
            expect(u?.isAdmin == true)

            await prisma.watchGroupUser.updateMany({
                where: { userId: users[1]?.details.id as number },
                data: { isAdmin: false }
            })
        })
    })

    describe("adding media", () => {
        const tmdbMovieDetailsMock = vi.spyOn(Object.getPrototypeOf(tmdb.movies), "details").mockResolvedValue(TmdbMockPayloads.movieDetails)
        const tmdbSeriesDetailsMock = vi.spyOn(Object.getPrototypeOf(tmdb.tvShows), "details").mockResolvedValue(TmdbMockPayloads.seriesDetails)

        afterAll(async () => {
            await Promise.all([
                prisma.watchGroupMovie.deleteMany(),
                prisma.watchGroupSeries.deleteMany()
            ])
        })

        afterEach(() => {
            tmdbMovieDetailsMock.mockClear()
            tmdbSeriesDetailsMock.mockClear()
        })

        describe("forbidden/unauth tests", () => {
            beforeAll(async () => {
                if (users.length < 3)
                    throw new Error("these tests require at least 3 users")
                await prisma.watchGroupUser.create({
                    data: { 
                        watchGroupId: watchgroup.id, 
                        userId: users[1]?.details.id as number,
                        accepted: true
                    }
                })
            })
            afterAll(async () => {
                await prisma.watchGroupUser.delete({
                    where: { watchGroupId_userId: {
                        watchGroupId: watchgroup.id, 
                        userId: users[1]?.details.id as number 
                    }}
                })
            })

            test("admin, not accepted", async () => {
                await prisma.watchGroupUser.updateMany({where: {userId: users[1]?.details.id as number}, data: {accepted: false, isAdmin: true}})
                const res = await users[1]?.agent.post(`/v1/watchgroups/${watchgroup.id}/movies`)
                    .send({id: TmdbMockPayloads.movieDetails.id})
                expect(res?.status).toBe(403)
                await prisma.watchGroupUser.updateMany({where: {userId: users[1]?.details.id as number}, data: {accepted: true, isAdmin: false}})
            })

            test("non-admin", async () => {
                const res = await users[1]?.agent.post(`/v1/watchgroups/${watchgroup.id}/movies`)
                    .send({id: TmdbMockPayloads.movieDetails.id})
                expect(res?.status).toBe(403)
            })

            test("non-member", async () => {
                const res = await users[2]?.agent.post(`/v1/watchgroups/${watchgroup.id}/movies`)
                    .send({id: TmdbMockPayloads.movieDetails.id})
                expect(res?.status).toBe(404)
            })
        })

        describe("media already in database", () => {
            beforeAll(async () => {
                await Promise.all([
                    prisma.movie.create({
                        data: { 
                            id: TmdbMockPayloads.movieDetails.id,
                            title: TmdbMockPayloads.movieDetails.title, 
                            originalTitle: TmdbMockPayloads.movieDetails.original_title, 
                            overview: TmdbMockPayloads.movieDetails.overview, 
                            posterPath: TmdbMockPayloads.movieDetails.poster_path,
                            backdropPath: TmdbMockPayloads.movieDetails.backdrop_path, 
                            releaseDate: TmdbMockPayloads.movieDetails.release_date, 
                            voteAverage: TmdbMockPayloads.movieDetails.vote_average, 
                            runtime: TmdbMockPayloads.movieDetails.runtime,
                            status: TmdbMockPayloads.movieDetails.status
                        } 
                    }),
                    prisma.series.create({
                        data: { 
                            id: TmdbMockPayloads.seriesDetails.id,
                            name: TmdbMockPayloads.seriesDetails.name, 
                            originalName: TmdbMockPayloads.seriesDetails.original_name,
                            overview: TmdbMockPayloads.seriesDetails.overview, 
                            posterPath: TmdbMockPayloads.seriesDetails.poster_path,
                            backdropPath: TmdbMockPayloads.seriesDetails.backdrop_path, 
                            firstAirDate: TmdbMockPayloads.seriesDetails.first_air_date, 
                            voteAverage: TmdbMockPayloads.seriesDetails.vote_average, 
                            status: TmdbMockPayloads.seriesDetails.status, 
                            seasons: TmdbMockPayloads.seriesDetails.seasons,
                            inProduction: TmdbMockPayloads.seriesDetails.in_production
                        } 
                    })
                ])
            })
            afterEach(async () => {
                await Promise.all([
                    prisma.watchGroupMovie.deleteMany(),
                    prisma.watchGroupSeries.deleteMany()
                ])
            })

            test("movie", async () => {
                const res = await users[0]?.agent.post(`/v1/watchgroups/${watchgroup.id}/movies`)
                    .send({id: TmdbMockPayloads.movieDetails.id})
                expect(res?.status).toBe(201)
                expect(tmdbMovieDetailsMock).not.toHaveBeenCalled()
                const wgMovie = await prisma.watchGroupMovie.findFirst({ where: {watchGroupId: watchgroup.id }})
                expect(wgMovie?.movieId).toBe(TmdbMockPayloads.movieDetails.id)
            })

            test("series", async () => {
                const res = await users[0]?.agent.post(`/v1/watchgroups/${watchgroup.id}/series`)
                    .send({id: TmdbMockPayloads.seriesDetails.id})
                expect(res?.status).toBe(201)
                expect(tmdbMovieDetailsMock).not.toHaveBeenCalled()
                const wgSeries = await prisma.watchGroupSeries.findFirst({ where: {watchGroupId: watchgroup.id }})
                expect(wgSeries?.seriesId).toBe(TmdbMockPayloads.seriesDetails.id)
            })

            describe("adding media twice", () => {
                test("add series twice", async () => {
                    await users[0]?.agent.post(`/v1/watchgroups/${watchgroup.id}/series`)
                        .send({id: TmdbMockPayloads.seriesDetails.id})
                    const res = await users[0]?.agent.post(`/v1/watchgroups/${watchgroup.id}/series`)
                        .send({id: TmdbMockPayloads.seriesDetails.id})
                    expect(res?.status).toBe(400)
                    expect(res?.body.code).toBe("P2002")
                })

                test("add movie twice", async () => {
                    await users[0]?.agent.post(`/v1/watchgroups/${watchgroup.id}/movies`)
                        .send({id: TmdbMockPayloads.movieDetails.id})
                    const res = await users[0]?.agent.post(`/v1/watchgroups/${watchgroup.id}/movies`)
                        .send({id: TmdbMockPayloads.movieDetails.id})
                    expect(res?.status).toBe(400)
                    expect(res?.body.code).toBe("P2002")
                })
            })
        })

        describe("media is not present in the database", () => {
            beforeAll(async () => {
                await Promise.all([
                    prisma.movie.deleteMany({where: {id: TmdbMockPayloads.movieDetails.id}}),
                    prisma.series.deleteMany({where: {id: TmdbMockPayloads.seriesDetails.id}})
                ])
            })

            test("movie", async () => {
                const res = await users[0]?.agent.post(`/v1/watchgroups/${watchgroup.id}/movies`)
                    .send({id: TmdbMockPayloads.movieDetails.id})
                expect(res?.status).toBe(201)
                expect(tmdbMovieDetailsMock).toHaveBeenCalled()
                const wgMovie = await prisma.watchGroupMovie.findFirst({ where: {watchGroupId: watchgroup.id }})
                expect(wgMovie?.movieId).toBe(TmdbMockPayloads.movieDetails.id)
            })
            test("series", async () => {
                const res = await users[0]?.agent.post(`/v1/watchgroups/${watchgroup.id}/series`)
                    .send({id: TmdbMockPayloads.seriesDetails.id})
                expect(res?.status).toBe(201)
                expect(tmdbSeriesDetailsMock).toHaveBeenCalled()
                const wgSeries = await prisma.watchGroupSeries.findFirst({ where: {watchGroupId: watchgroup.id }})
                expect(wgSeries?.seriesId).toBe(TmdbMockPayloads.seriesDetails.id)
            })
        })
    })

    describe("removing media", () => {
        beforeAll(async () => {
            await Promise.all([
                prisma.watchGroupMovie.create({
                    data: {
                        watchGroupId: watchgroup.id, 
                        movieId: movies[0]?.id as number
                    }
                }),
                prisma.watchGroupSeries.create({
                    data: {
                        watchGroupId: watchgroup.id, 
                        seriesId: series[0]?.id as number
                    }
                })
            ])
        })

        afterAll(async () => {
            try {
                await Promise.all([
                    prisma.watchGroupMovie.delete({
                        where: { watchGroupId_movieId: {
                            watchGroupId: watchgroup.id, 
                            movieId: movies[0]?.id as number
                        }}
                    }),
                    prisma.watchGroupSeries.delete({
                        where: { watchGroupId_seriesId: {
                            watchGroupId: watchgroup.id, 
                            seriesId: series[0]?.id as number
                        }}
                    })
                ])
            }
            catch(e: any) {
                if (!("code" in e && e.code == "P2025"))
                    throw e
            }
            
        })

        test("movie" , async () => {
            const res = await users[0]?.agent.delete(`/v1/watchgroups/${watchgroup.id}/movies/${movies[0]?.id}`)
            expect(res?.status).toBe(200)
            const wgm = await prisma.watchGroupMovie.findFirst({where: {watchGroupId: watchgroup.id}})
            expect(wgm).toBeFalsy()
        })

        test("series", async () => {
            const res = await users[0]?.agent.delete(`/v1/watchgroups/${watchgroup.id}/series/${series[0]?.id}`)
            expect(res?.status).toBe(200)
            const wgs = await prisma.watchGroupSeries.findFirst({where: {watchGroupId: watchgroup.id}})
            expect(wgs).toBeFalsy()
        })
    })
    
    describe("updating media", () => {
        beforeAll(async () => {
            await Promise.all([
                prisma.watchGroupMovie.create({
                    data: {
                        watchGroupId: watchgroup.id, 
                        movieId: movies[0]?.id as number
                    }
                }),
                prisma.watchGroupSeries.create({
                    data: {
                        watchGroupId: watchgroup.id, 
                        seriesId: series[0]?.id as number
                    }
                })
            ])
        })

        afterAll(async () => {
            try {
                await Promise.all([
                    prisma.watchGroupMovie.delete({
                        where: { watchGroupId_movieId: {
                            watchGroupId: watchgroup.id, 
                            movieId: movies[0]?.id as number
                        }}
                    }),
                    prisma.watchGroupSeries.delete({
                        where: { watchGroupId_seriesId: {
                            watchGroupId: watchgroup.id, 
                            seriesId: series[0]?.id as number
                        }}
                    })
                ])
            }
            catch(e: any) {
                if (!("code" in e && e.code == "P2025"))
                    throw e
            }
            
        })

        test("movie" , async () => {
            const res = await users[0]?.agent.put(`/v1/watchgroups/${watchgroup.id}/movies/${movies[0]?.id}`)
                .send({status: "WATCHED" satisfies WatchStatus})
            expect(res?.status).toBe(200)
            const wgm = await prisma.watchGroupMovie.findFirst({where: {watchGroupId: watchgroup.id}})
            expect(wgm?.status).toBe("WATCHED" satisfies WatchStatus)
        })

        test("series", async () => {
            const res = await users[0]?.agent.put(`/v1/watchgroups/${watchgroup.id}/series/${series[0]?.id}`)
                .send({status: "DROPPED" satisfies WatchStatus})
            expect(res?.status).toBe(200)
            const wgs = await prisma.watchGroupSeries.findFirst({where: {watchGroupId: watchgroup.id}})
            expect(wgs?.status).toBe("DROPPED" satisfies WatchStatus)
        })

        test("invalid status", async () => {
            const res = await users[0]?.agent.put(`/v1/watchgroups/${watchgroup.id}/series/${series[0]?.id}`)
                .send({status: "idk"})
            expect(res?.status).toBe(400)
        })
    })

    describe("media reads and comparison", () => {
        beforeAll(async () => {
            await Promise.all([
                prisma.watchGroupMovie.createMany({
                    data: movies
                        .filter((_m, i) => i < movies.length-2) // last 2 movies arent included
                        .map((m, i) => {
                            return {
                                movieId: m.id, 
                                status: "IN_PROGRESS",
                                watchGroupId: watchgroup.id,
                                dateAdded:
                                    i % 3 == 0 ? 
                                        new Date(2000, 6, 7) : 
                                    i % 5 == 0 ?
                                        new Date(2001, 6, 7) :
                                        new Date(1967, 6, 7),
                                dateUpdated:
                                    i % 3 == 0 ? 
                                        new Date(2000, 6, 7) : 
                                    i % 5 == 0 ?
                                        new Date(2001, 6, 7) :
                                        new Date(1967, 6, 7),
                            } satisfies WatchGroupMovieCreateManyInput
                        }) 
                }),
                prisma.watchGroupSeries.createMany({
                    data: series
                        .filter((_s, i) => i < series.length-2) // last 2 series arent included
                        .map((m, i) => {
                            return {
                                seriesId: m.id, 
                                watchGroupId: watchgroup.id,
                                status: "DROPPED",
                                dateAdded:
                                    i % 3 == 0 ? 
                                        new Date(2000, 6, 7) : 
                                    i % 5 == 0 ?
                                        new Date(2001, 6, 7) :
                                        new Date(1967, 6, 7),
                                dateUpdated: 
                                    i % 3 == 0 ? 
                                        new Date(2000, 6, 7) : 
                                    i % 5 == 0 ?
                                        new Date(2001, 6, 7) :
                                        new Date(1967, 6, 7),
                            } satisfies WatchGroupSeriesCreateManyInput
                        }) 
                }),
                // users[0] = creator
                // users[1] = invited, not accepted
                // users[..i] = accepted
                // users[last] = not invited
                prisma.watchGroupUser.createMany({
                    data: users
                        .filter((_u, i) => i != 0 && i != users.length - 1)
                        .map((u, i) => {
                            return {
                                userId: u.details.id,
                                accepted: i == 0 ? false : true,
                                watchGroupId: watchgroup.id
                            } as WatchGroupUserCreateManyInput 
                        })
                })
                    
            ])
        })

        afterAll(async () => {
            await Promise.all([
                prisma.watchGroupMovie.deleteMany(),
                prisma.watchGroupSeries.deleteMany(),
                prisma.watchGroupUser.deleteMany({ where: {userId: {not: users[0]?.details.id as number}}})
            ])
        })

        describe("bad query param", () => {
            test("returns error 400 on get media-list movies", async () => {
                const params = new URLSearchParams({"lastUserId": "s"})
                const res = await users[0]?.agent.get(`/v1/watchgroups/${watchgroup.id}/media-list/movies/${movies[0]?.id}?${params.toString()}`)
                expect(res?.status).toBe(400)
            })

            test("returns error 400 on get media-list series", async () => {
                const params = new URLSearchParams({"lastUserId": "s"})
                const res = await users[0]?.agent.get(`/v1/watchgroups/${watchgroup.id}/media-list/series/${series[0]?.id}?${params.toString()}`)
                expect(res?.status).toBe(400)
            })
        })

        describe("unauth tests", () => {
            test("read media-list", async () => {
                const [nonMember, notAccepted] = await Promise.all([
                    users[users.length-1]?.agent.get(`/v1/watchgroups/${watchgroup.id}/media-list`),
                    users[1]?.agent.get(`/v1/watchgroups/${watchgroup.id}/media-list`)
                ])
                expect(nonMember?.status).toBe(404) // user not found in watch group
                expect(notAccepted?.status).toBe(403)
            })

            test("read media-list movie", async () => {
                const [nonMember, notAccepted] = await Promise.all([
                    users[users.length-1]?.agent.get(`/v1/watchgroups/${watchgroup.id}/media-list/movies/${movies[0]?.id}`),
                    users[1]?.agent.get(`/v1/watchgroups/${watchgroup.id}/media-list/movies/${movies[0]?.id}`)
                ])
                expect(nonMember?.status).toBe(404) // user not found in watch group
                expect(notAccepted?.status).toBe(403)
            })

            test("read media-list series", async () => {
                const [nonMember, notAccepted] = await Promise.all([
                    users[users.length-1]?.agent.get(`/v1/watchgroups/${watchgroup.id}/media-list/series/${series[0]?.id}`),
                    users[1]?.agent.get(`/v1/watchgroups/${watchgroup.id}/media-list/series/${series[0]?.id}`)
                ])
                expect(nonMember?.status).toBe(404) // user not found in watch group
                expect(notAccepted?.status).toBe(403)
            })
        })

        describe("get watch group media-list", () => {
            const takeAmount = 20;

            type WatchGroupSeriesRes = {
                dateAdded: string;
                dateUpdated: string;
                status: WatchStatus
                series: Omit<Series, "seasons" | "overview">
            }
            type WatchGroupMovieRes = {
                dateAdded: string;
                dateUpdated: string;
                status: WatchStatus
                movie: Omit<Movie, "overview">
            }

            test("returns paginated view ordered by date updated", async () => {
                const res = await users[0]?.agent.get(`/v1/watchgroups/${watchgroup.id}/media-list`)
                expect(res?.status).toBe(200)
                expect(res?.body.data.watchGroupSeries.length).toBe(takeAmount)
                expect(res?.body.data.watchGroupMovies.length).toBe(takeAmount)
                expect(res?.body.data.watchGroupSeries[0].series.id).toBe(series[5]?.id) // latest dateAdded with id sort
                expect(res?.body.data.watchGroupMovies[0].movie.id).toBe(movies[5]?.id)

                const firstMovies = res?.body.data.watchGroupMovies.map((m: WatchGroupMovieRes) => m.movie.id)
                const firstSeries = res?.body.data.watchGroupSeries.map((s: WatchGroupSeriesRes) => s.series.id)

                const params = new URLSearchParams()
                params.append("lastMovieId", res?.body.data.watchGroupMovies.at(-1).movie.id)
                params.append("lastSeriesId", res?.body.data.watchGroupSeries.at(-1).series.id)

                // note: series and movie length is 25
                // last 2 arent included (see beforeAll in this describe block)
                const paginatedRes = await users[0]?.agent.get(`/v1/watchgroups/${watchgroup.id}/media-list?${params.toString()}`)
                expect(paginatedRes?.status).toBe(200)
                expect(paginatedRes?.body.data.watchGroupMovies.length).toBe(3)
                expect(paginatedRes?.body.data.watchGroupSeries.length).toBe(3)

                const secMovies = paginatedRes?.body.data.watchGroupMovies.map((m: WatchGroupMovieRes) => m.movie.id)
                const secSeries = paginatedRes?.body.data.watchGroupSeries.map((s: WatchGroupSeriesRes) => s.series.id)

                const wgMovies = await prisma.watchGroupMovie.findMany({ orderBy: [
                    {dateUpdated: "desc"},
                    {dateAdded: "desc"},
                    {movieId: "asc"}
                ]})
                const wgSeries = await prisma.watchGroupSeries.findMany({ orderBy: [
                    {dateUpdated: "desc"},
                    {dateAdded: "desc"},
                    {seriesId: "asc"}
                ]})
                
                expect([...firstMovies, ...secMovies]).toEqual(wgMovies.map(m => m.movieId))
                expect([...firstSeries, ...secSeries]).toEqual(wgSeries.map(s => s.seriesId))
            })

            test("returns search results", async () => {
                const search = new URLSearchParams({"search": `99`}) // series 999 - series 990
                const res = await users[0]?.agent.get(`/v1/watchgroups/${watchgroup.id}/media-list?${search.toString()}`)
                expect(res?.body.data.watchGroupSeries.length).toBe(10)
                expect(res?.body.data.watchGroupMovies.length).toBe(0)
                expect(res?.body.data.watchGroupSeries.map((s: WatchGroupSeriesRes) => s.series.id)).toEqual(expect.arrayContaining(series.slice(0, 10).map(s => s.id)))
            })

            test("filters by watch status", async () => {
                // all movies are in_progress, all series are dropped
                await prisma.watchGroupSeries.updateMany({ where: {seriesId: series[0]?.id as number}, data: {status: "PLANNED"}})

                const search = new URLSearchParams({"status": `planned`}) 
                const res = await users[0]?.agent.get(`/v1/watchgroups/${watchgroup.id}/media-list?${search.toString()}`)
                expect(res?.body.data.watchGroupSeries.length).toBe(1)
                expect(res?.body.data.watchGroupMovies.length).toBe(0)
                expect(res?.body.data.watchGroupSeries[0].series.id).toBe(series[0]?.id)

                search.set("status", "in_progress")
                const res2 = await users[0]?.agent.get(`/v1/watchgroups/${watchgroup.id}/media-list?${search.toString()}`)
                expect(res2?.body.data.watchGroupSeries.length).toBe(0)
                expect(res2?.body.data.watchGroupMovies.length).toBe(20)
                
                await prisma.watchGroupSeries.updateMany({ 
                    where: {seriesId: series[0]?.id as number}, 
                    data: {status: "WATCHED", dateUpdated: new Date(2001, 6, 7)} // match this with beforeAll in this describe block
                })
            })

            test("filters by movie or series", async () => {
                const resMovies = await users[0]?.agent.get(`/v1/watchgroups/${watchgroup.id}/media-list/movies`)
                expect(resMovies?.status).toBe(200)
                expect(resMovies?.body.data).toEqual(expect.any(Array))
                expect(resMovies?.body.data[0].movie.id).toBe(movies[5]?.id) // latest dateAdded with id sort

                const resSeries = await users[0]?.agent.get(`/v1/watchgroups/${watchgroup.id}/media-list/series`)
                expect(resSeries?.status).toBe(200)
                expect(resSeries?.body.data).toEqual(expect.any(Array))
                expect(resSeries?.body.data[0].series.id).toBe(series[5]?.id) // latest dateAdded with id sort
            })
        })

        describe("get member watchlist details", () => {
            test("returns on movies path", async () => {
                const res = await users[0]?.agent.get(`/v1/watchgroups/${watchgroup.id}/media-list/movies/${movies[0]?.id}`)
                expect(res?.status).toBe(200)
                expect(res?.body.data).toEqual(expect.any(Array))
                expect(res?.body.data[0].id).toEqual(expect.any(Number))
                expect(res?.body.data[0].username).toEqual(expect.any(String))
                expect(res?.body.data[0].pfpPath).toEqual(expect.any(String))
                expect(res?.body.data[0].status).toBe("IN_PROGRESS" satisfies WatchStatus)
            })

            test("returns on series path", async () => {
                const res = await users[0]?.agent.get(`/v1/watchgroups/${watchgroup.id}/media-list/series/${series[0]?.id}`)
                expect(res?.status).toBe(200)
                expect(res?.body.data).toEqual(expect.any(Array))
                expect(res?.body.data[0].id).toEqual(expect.any(Number))
                expect(res?.body.data[0].username).toEqual(expect.any(String))
                expect(res?.body.data[0].pfpPath).toEqual(expect.any(String))
                expect(res?.body.data[0].status).toBe("WATCHED" satisfies WatchStatus)
            })

            test("search users", async () => {
                const queryParams = new URLSearchParams({search: "sEr2"})
                const res = await users[0]?.agent.get(`/v1/watchgroups/${watchgroup.id}/media-list/movies/${movies[0]?.id}?${queryParams.toString()}`)
                expect(res?.status).toBe(200)
                expect(res?.body.data.length).toBe(1)
                expect(res?.body.data.map((u: WatchGroupUserWatchlistType) => u.id)).toEqual(expect.arrayContaining([users[2]?.details.id]))
            })
        })

        // on movie path only since its similar anyway
        describe("member watchlist details pagination", () => {
            class NewMembers {
                static list: User[] = []

                static async getValidOrder() {
                    // has added to watchlist
                    const wlu = await prisma.watchListMovie.findMany({
                        where: {
                            movieId: movies[0]?.id as number,
                            user: {watchGroupUser: {some: {accepted: true, watchGroupId: watchgroup.id}}}
                        },
                        orderBy: [
                            {dateUpdated: "desc"},
                            {dateAdded: "desc"},
                            {userId: "asc"}
                        ]
                    })

                    // has not added to watchlist (nulls)
                    const noWlu = await prisma.user.findMany({
                        where: { 
                            watchListMovie: {none: {movieId: movies[0]?.id as number}},
                            watchGroupUser: {some: {accepted: true, watchGroupId: watchgroup.id}}
                        },
                        orderBy: {id: "asc"}
                    })

                    return [
                        ...wlu.map(u => u.userId),
                        ...noWlu.map(u => u.id)
                    ]
                }

                static async seedWatchlist(memArr: User[] = this.list) {
                    await prisma.watchListMovie.createMany({
                        data: memArr
                            .map((m, i) => {
                                return {
                                    userId: m.id,
                                    movieId: movies[0]?.id as number,
                                    dateUpdated: i % 2 == 0 ? 
                                        new Date(2000, 6, 7) :
                                        new Date(1999, 6, 7),
                                    dateAdded: i % 2 == 0 ? 
                                        new Date(2000, 6, 7) :
                                        new Date(1999, 6, 7),
                                } satisfies WatchListMovieCreateManyInput
                            })
                    })
                }

                static async deleteWatchlist() {
                    await prisma.watchListMovie.deleteMany({
                        where: { userId: {in: this.list.map(u => u.id)} }
                    })
                }
            }

            beforeAll(async () => {
                const newUserList: UserCreateManyInput[] = []
                for (let i = 0; i < 25; i++) {
                    newUserList.push({
                        username: `newMember${i}`,
                        password: "abc",
                    })
                }
                NewMembers.list = await prisma.user.createManyAndReturn({data: newUserList})
                await prisma.watchGroupUser.createMany({
                    data: NewMembers.list.map(m => {
                        return {
                            userId: m.id,
                            watchGroupId: watchgroup.id,
                            accepted: true,
                        } satisfies WatchGroupUserCreateManyInput 
                    })
                })
            })

            afterAll(async () => {
                await prisma.user.deleteMany({where: {id: {in: NewMembers.list.map(m => m.id)}}})
            })

            describe("first last user added to watchlist, first user next page has not", () => {
                beforeAll(async () => {
                    const withWatchCount = await prisma.watchListMovie.count({where: {movieId: movies[0]?.id as number}})
                    await NewMembers.seedWatchlist(NewMembers.list.filter((_m, i) => i + withWatchCount <= 20))
                })
                afterAll(async () => {
                    await NewMembers.deleteWatchlist()
                })

                test("pagination order", async () => {
                    const res = await users[0]?.agent.get(`/v1/watchgroups/${watchgroup.id}/media-list/movies/${movies[0]?.id}`)
                    expect(res?.body.data.at(-1).status).toBeDefined()
                    const lastUserId = res?.body.data.at(-1).id as number
                    const params = new URLSearchParams({"lastUserId": lastUserId.toString()})
                    const paginatedRes = await users[0]?.agent.get(`/v1/watchgroups/${watchgroup.id}/media-list/movies/${movies[0]?.id}?${params.toString()}`)
                    expect(paginatedRes?.status).toBe(200)
                    expect(paginatedRes?.body.data[0].status).toBeNull()

                    const prevIds = res?.body.data.map((u: WatchGroupUserWatchlistType) => u.id)
                    const newIds = paginatedRes?.body.data.map((u: WatchGroupUserWatchlistType) => u.id)

                    expect([...prevIds, ...newIds]).toEqual(await NewMembers.getValidOrder())
                })
            })

            describe("last user hasn't added to watchlist", () => {
                beforeAll(async () => {
                    await NewMembers.seedWatchlist(NewMembers.list.filter((_m, i) => i % 2 != 0))
                })

                afterAll(async () => {
                    await NewMembers.deleteWatchlist()
                })

                test("pagination order", async () => {
                    const res = await users[0]?.agent.get(`/v1/watchgroups/${watchgroup.id}/media-list/movies/${movies[0]?.id}`)
                    const lastUserId = res?.body.data.at(-1).id as number
                    const params = new URLSearchParams({"lastUserId": lastUserId.toString()})
                    const paginatedRes = await users[0]?.agent.get(`/v1/watchgroups/${watchgroup.id}/media-list/movies/${movies[0]?.id}?${params.toString()}`)
                    expect(paginatedRes?.status).toBe(200)

                    const prevIds = res?.body.data.map((u: WatchGroupUserWatchlistType) => u.id)
                    const newIds = paginatedRes?.body.data.map((u: WatchGroupUserWatchlistType) => u.id)

                    expect([...prevIds, ...newIds]).toEqual(await NewMembers.getValidOrder())
                })
            })

            describe("all users have added to watchlist", () => {
                beforeAll(async () => {
                    await NewMembers.seedWatchlist()
                })

                afterAll(async () => {
                    await NewMembers.deleteWatchlist()
                })

                test("pagination order", async () => {
                    const res = await users[0]?.agent.get(`/v1/watchgroups/${watchgroup.id}/media-list/movies/${movies[0]?.id}`)
                    const lastUserId = res?.body.data.at(-1).id as number
                    const params = new URLSearchParams({"lastUserId": lastUserId.toString()})
                    const paginatedRes = await users[0]?.agent.get(`/v1/watchgroups/${watchgroup.id}/media-list/movies/${movies[0]?.id}?${params.toString()}`)
                    expect(paginatedRes?.status).toBe(200)

                    const prevIds = res?.body.data.map((u: WatchGroupUserWatchlistType) => u.id)
                    const newIds = paginatedRes?.body.data.map((u: WatchGroupUserWatchlistType) => u.id)

                    expect([...prevIds, ...newIds]).toEqual(await NewMembers.getValidOrder())
                })
            })
        })
    })
})