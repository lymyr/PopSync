import { expect, test, describe, beforeAll, vi, afterAll, afterEach, beforeEach } from "vitest";
import tmdb from "../../../lib/tmdb.ts";
import TmdbMockPayloads from "../../mocks/TmdbMockPayloads.ts";
import { testUserGen, type TestUser } from "../../utils/userGeneration.ts";
import { prisma } from "../../../lib/prisma.ts";
import generateMockId from "../../utils/generateMockId.ts";
import request  from "supertest";
import app from "../../../app.ts";

let user: TestUser;
let otherUser: TestUser;
beforeAll(async () => {
    const users = await testUserGen(2)
    user = users[0] as TestUser
    otherUser = users[1] as TestUser

    vi.spyOn(Object.getPrototypeOf(tmdb.movies), "details").mockResolvedValue(TmdbMockPayloads.movieDetails)
    vi.spyOn(Object.getPrototypeOf(tmdb.tvShows), "details").mockResolvedValue(TmdbMockPayloads.seriesDetails)

    await Promise.all([
        user.agent.get(`/v1/media/movies/${TmdbMockPayloads.movieDetails.id}`),
        user.agent.get(`/v1/media/series/${TmdbMockPayloads.seriesDetails.id}`)
    ])
})

afterAll(async () => {
    await Promise.all([
        prisma.user.deleteMany(), 
        prisma.session.deleteMany(),
        prisma.movie.deleteMany(),
        prisma.series.deleteMany()
    ])
})


// user that is not logged in
// should catch isAuth for other endpoints as well
// kinda tedious to put this test in each endpoint =~=
test("unauthorized endpoint check", async () => {
    const res = await request(app).get(`/v1/users/${user.details.id}/watchlist`)
    expect(res.status).toBe(401)
})

test.todo("watchlist search")

describe("movies", () => {
    afterEach(async () => {
        await prisma.watchListMovie.deleteMany()
    })

    describe("bad payload tests", () => {
        test("missing hasWatched", async () => {
            const res = await user.agent.post(`/v1/users/${user.details.id}/watchlist/movies`)
                .send({
                    id: TmdbMockPayloads.movieDetails.id,
                    rating: null
                })
            expect(res.status).toBe(400)
        })

        test("invalid hasWatched", async () => {
            const res = await user.agent.post(`/v1/users/${user.details.id}/watchlist/movies`)
                .send({
                    id: TmdbMockPayloads.movieDetails.id,
                    hasWatched: "watched",
                    rating: 8
                })
            expect(res.status).toBe(400)
        })

        test("missing rating", async () => {
            const res = await user.agent.post(`/v1/users/${user.details.id}/watchlist/movies`)
                .send({
                    id: TmdbMockPayloads.movieDetails.id,
                    hasWatched: false
                })
            expect(res.status).toBe(400)
        })

        test("negative rating", async () => {
            const res = await user.agent.post(`/v1/users/${user.details.id}/watchlist/movies`)
                .send({
                    id: TmdbMockPayloads.movieDetails.id,
                    hasWatched: false,
                    rating: -1
                })
            expect(res.status).toBe(400)
        })

        test("rating > 10", async () => {
            const res = await user.agent.post(`/v1/users/${user.details.id}/watchlist/movies`)
                .send({
                    id: TmdbMockPayloads.movieDetails.id,
                    hasWatched: false,
                    rating: 10.0000001
                })
            expect(res.status).toBe(400)
        })

        test("rating string", async () => {
            const res = await user.agent.post(`/v1/users/${user.details.id}/watchlist/movies`)
                .send({
                    id: TmdbMockPayloads.movieDetails.id,
                    hasWatched: false,
                    rating: "one"
                })
            expect(res.status).toBe(400)
        })
    })

    describe("valid endpoints", () => {
        test("adds existing movie record to watchlist", async () => {
            const res = await user.agent.post(`/v1/users/${user.details.id}/watchlist/movies`)
                .send({
                    id: TmdbMockPayloads.movieDetails.id,
                    hasWatched: false,
                    rating: 0
                })
            const watchlist = await prisma.watchListMovie.findFirst({
                where: {
                    userId: user.details.id,
                    movieId: TmdbMockPayloads.movieDetails.id
                }
            })

            expect(res.status).toBe(201)
            expect(watchlist?.movieId).toBe(TmdbMockPayloads.movieDetails.id)
            expect(watchlist?.userId).toBe(user.details.id)
        })

        describe("update and delete", () => {
            beforeEach(async () => {
                await prisma.watchListMovie.create({data: {
                    userId: user.details.id,
                    movieId: TmdbMockPayloads.movieDetails.id,
                    hasWatched: false,
                    rating: null
                }})
            }) 

            test("update watchlist", async () => {
                await user.agent.put(`/v1/users/${user.details.id}/watchlist/movies/${TmdbMockPayloads.movieDetails.id}`)
                    .send({
                        hasWatched: true,
                        rating: 10
                    })

                const updatedWatchlist = await prisma.watchListMovie.findFirst({
                    where: {
                        userId: user.details.id,
                        movieId: TmdbMockPayloads.movieDetails.id
                    }
                })
                expect(updatedWatchlist?.hasWatched).toBe(true)
                expect(updatedWatchlist?.rating).toBeCloseTo(10, 4)
            })

            test("update watchlist with decimal input, rounded off to the nearest 4th decimal digit", async () => {
                await user.agent.put(`/v1/users/${user.details.id}/watchlist/movies/${TmdbMockPayloads.movieDetails.id}`)
                    .send({
                        hasWatched: true,
                        rating: "9.32545756"
                    })
                const updatedWatchlist = await prisma.watchListMovie.findFirst({
                    where: {
                        userId: user.details.id,
                        movieId: TmdbMockPayloads.movieDetails.id
                    }
                })
                expect(updatedWatchlist?.rating).toBeCloseTo(9.3255, 4)
            })
            
            test("remove watchlist", async () => {
                const res = await user.agent.delete(`/v1/users/${user.details.id}/watchlist/movies/${TmdbMockPayloads.movieDetails.id}`)
                expect(res.status).toBe(200)

                const deletedWList = await prisma.watchListMovie.findFirst({
                    where: {
                        userId: user.details.id,
                        movieId: TmdbMockPayloads.movieDetails.id
                    }
                })
                expect(deletedWList).toBeNull()
            })
        })
    })

    describe("unauthorized endpoints", () => {
        test("adds existing movie record to watchlist", async () => {
            const res = await user.agent.post(`/v1/users/${otherUser.details.id}/watchlist/movies`)
                .send({
                    id: TmdbMockPayloads.movieDetails.id,
                    hasWatched: false,
                    rating: 0
                })
            expect(res.status).toBe(403)
        })

        test("reject non-existing record to watchlist", async () => {
            const mockId = generateMockId([TmdbMockPayloads.movieDetails.id])
            const res = await user.agent.post(`/v1/users/${user.details.id}/watchlist/movies`)
                .send({
                    id: mockId,
                    hasWatched: false,
                    rating: 7
                })
            const watchlist = await prisma.watchListMovie.findFirst({
                where: {
                    userId: user.details.id,
                    movieId: mockId
                }
            })

            expect(res.status).toBe(404)
            expect(watchlist).toBeNull()
        })

        describe("update and delete", () => {
            beforeEach(async () => {
                await prisma.watchListMovie.create({data: {
                    userId: otherUser.details.id,
                    movieId: TmdbMockPayloads.movieDetails.id,
                    hasWatched: false,
                    rating: null
                }})
            })

            test("update watchlist", async () => {
                const res = await user.agent.put(`/v1/users/${otherUser.details.id}/watchlist/movies/${TmdbMockPayloads.movieDetails.id}`)
                    .send({
                        hasWatched: true,
                        rating: 10
                    })
                expect(res.status).toBe(403)
            })

            test("remove watchlist", async () => {
                const res = await user.agent.delete(`/v1/users/${otherUser.details.id}/watchlist/movies/${TmdbMockPayloads.movieDetails.id}`)
                expect(res.status).toBe(403)
            })
        })
    })
})

describe("series", () => {
    afterEach(async () => {
        await prisma.watchListSeries.deleteMany()
    })

    describe("bad payload tests", () => {
        test("missing hasWatched", async () => {
            const res = await user.agent.post(`/v1/users/${user.details.id}/watchlist/series`)
                .send({
                    id: TmdbMockPayloads.seriesDetails.id,
                    rating: null
                })
            expect(res.status).toBe(400)
        })

        test("invalid hasWatched", async () => {
            const res = await user.agent.post(`/v1/users/${user.details.id}/watchlist/series`)
                .send({
                    id: TmdbMockPayloads.seriesDetails.id,
                    hasWatched: "watched",
                    rating: 8
                })
            expect(res.status).toBe(400)
        })

        test("missing rating", async () => {
            const res = await user.agent.post(`/v1/users/${user.details.id}/watchlist/series`)
                .send({
                    id: TmdbMockPayloads.seriesDetails.id,
                    hasWatched: false
                })
            expect(res.status).toBe(400)
        })

        test("negative rating", async () => {
            const res = await user.agent.post(`/v1/users/${user.details.id}/watchlist/series`)
                .send({
                    id: TmdbMockPayloads.seriesDetails.id,
                    hasWatched: false,
                    rating: -1
                })
            expect(res.status).toBe(400)
        })

        test("rating > 10", async () => {
            const res = await user.agent.post(`/v1/users/${user.details.id}/watchlist/series`)
                .send({
                    id: TmdbMockPayloads.seriesDetails.id,
                    hasWatched: false,
                    rating: 10.0000001
                })
            expect(res.status).toBe(400)
        })

        test("rating string", async () => {
            const res = await user.agent.post(`/v1/users/${user.details.id}/watchlist/series`)
                .send({
                    id: TmdbMockPayloads.seriesDetails.id,
                    hasWatched: false,
                    rating: "one"
                })
            expect(res.status).toBe(400)
        })
    })

    describe("valid endpoints", () => {
        test("adds existing series record to watchlist", async () => {
            const res = await user.agent.post(`/v1/users/${user.details.id}/watchlist/series`)
                .send({
                    id: TmdbMockPayloads.seriesDetails.id,
                    hasWatched: false,
                    rating: null
                })
            const watchlist = await prisma.watchListSeries.findFirst({
                where: {
                    userId: user.details.id,
                    seriesId: TmdbMockPayloads.seriesDetails.id
                }
            })

            expect(res.status).toBe(201)
            expect(watchlist?.seriesId).toBe(TmdbMockPayloads.seriesDetails.id)
            expect(watchlist?.userId).toBe(user.details.id)
        })

        describe("update and delete", () => {
            beforeEach(async () => {
                await prisma.watchListSeries.create({data: {
                    userId: user.details.id,
                    seriesId: TmdbMockPayloads.seriesDetails.id,
                    hasWatched: false,
                    rating: null
                }})
            })

            test("update watchlist", async () => {
                const res = await user.agent.put(`/v1/users/${user.details.id}/watchlist/series/${TmdbMockPayloads.seriesDetails.id}`)
                    .send({
                        hasWatched: true,
                        rating: 5
                    })
                expect(res.status).toBe(200)
                
                const updatedWatchlist = await prisma.watchListSeries.findFirst({
                    where: {
                        userId: user.details.id,
                        seriesId: TmdbMockPayloads.seriesDetails.id
                    }
                })
                expect(updatedWatchlist?.hasWatched).toBe(true)
                expect(updatedWatchlist?.rating).toBeCloseTo(5, 4)
            })

            test("update watchlist with decimal input, rounded off to the nearest 4th decimal digit", async () => {
                await user.agent.put(`/v1/users/${user.details.id}/watchlist/series/${TmdbMockPayloads.seriesDetails.id}`)
                    .send({
                        hasWatched: true,
                        rating: "0.12732"
                    })
                const updatedWatchlist = await prisma.watchListSeries.findFirst({
                    where: {
                        userId: user.details.id,
                        seriesId: TmdbMockPayloads.seriesDetails.id
                    }
                })
                expect(updatedWatchlist?.rating).toBeCloseTo(0.1273, 4)
            })

            test("remove watchlist", async () => {
                const wlist = await prisma.watchListSeries.findFirst({
                    where: {
                        userId: user.details.id,
                        seriesId: TmdbMockPayloads.seriesDetails.id
                    }
                })
                expect(wlist).not.toBeNull()

                await user.agent.delete(`/v1/users/${user.details.id}/watchlist/series/${TmdbMockPayloads.seriesDetails.id}`)

                const deletedWList = await prisma.watchListSeries.findFirst({
                    where: {
                        userId: user.details.id,
                        seriesId: TmdbMockPayloads.seriesDetails.id
                    }
                })
                expect(deletedWList).toBeNull()
            })
        })
    })

    describe("unauthorized endpoints", () => {
        test("adds existing series record to watchlist", async () => {
            const res = await user.agent.post(`/v1/users/${otherUser.details.id}/watchlist/series`)
                .send({
                    id: TmdbMockPayloads.seriesDetails.id,
                    hasWatched: false,
                    rating: 0
                })
            expect(res.status).toBe(403)
        })

        test("reject non-existing record to watchlist", async () => {
            const mockId = generateMockId([TmdbMockPayloads.seriesDetails.id])
            const res = await user.agent.post(`/v1/users/${user.details.id}/watchlist/series`)
                .send({
                    id: mockId,
                    hasWatched: false,
                    rating: null
                })
            const watchlist = await prisma.watchListSeries.findFirst({
                where: {
                    userId: user.details.id,
                    seriesId: mockId
                }
            })

            expect(res.status).toBe(404)
            expect(watchlist).toBeNull()
        })

        describe("update and delete", () => {
            beforeEach(async () => {
                await prisma.watchListSeries.create({data: {
                    userId: otherUser.details.id,
                    seriesId: TmdbMockPayloads.seriesDetails.id,
                    hasWatched: false,
                    rating: null
                }})
            })

            test("update watchlist", async () => {
                const res = await user.agent.put(`/v1/users/${otherUser.details.id}/watchlist/series/${TmdbMockPayloads.seriesDetails.id}`)
                    .send({ hasWatched: true, rating: 10 })
                expect(res.status).toBe(403)
            })
            test("remove watchlist", async () => {
                const res = await user.agent.delete(`/v1/users/${otherUser.details.id}/watchlist/series/${TmdbMockPayloads.seriesDetails.id}`)
                expect(res.status).toBe(403)
            })
        })
    })

    // future implementation
    test.todo("episode tracker")
})
