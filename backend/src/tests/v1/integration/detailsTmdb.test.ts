import { describe, test, beforeAll, expect, afterEach, vi, afterAll } from "vitest";
import { testUserGen } from "../../utils/userGeneration.ts";
import type { TestUser } from "../../utils/userGeneration.ts";
import { prisma } from "../../../lib/prisma.ts";
import tmdb from "../../../lib/tmdb.ts";
import TmdbMockPayloads from "../../mocks/TmdbMockPayloads.ts";

let user: TestUser;
beforeAll(async () => {
    // NOTE: invalid id inputs are not checked due to mocks
    vi.spyOn(Object.getPrototypeOf(tmdb.movies), "details").mockResolvedValue(TmdbMockPayloads.movieDetails)
    vi.spyOn(Object.getPrototypeOf(tmdb.tvShows), "details").mockResolvedValue(TmdbMockPayloads.seriesDetails)
    user = (await testUserGen(1))[0] as TestUser
})

afterAll(async () => {
    await Promise.all([
        prisma.user.deleteMany(),
        prisma.session.deleteMany()
    ])
})

afterEach(async () => {
    await Promise.all([
        prisma.movie.deleteMany(), 
        prisma.series.deleteMany()
    ])
})

type mediaType = "movies" | "series"
async function getDetails(type: mediaType, id?: string | number) {
    return user.agent.get(`/v1/media/${type}/${id}`)
}

// todo: add tests for missing dates, overview, poster path, and backdrop path
describe("movies", () => {
    test("returns movie details", async () => {
        const res = await getDetails("movies", TmdbMockPayloads.movieDetails.id)
        expect(res.status).toBe(200)
        expect(res.body.data.title).not.toBeUndefined()
    })

    test("returns watchlist property", async () => {
        await getDetails("movies", TmdbMockPayloads.movieDetails.id)
        const wl = await prisma.watchListMovie.create({
            data: {
                userId: user.details.id,
                movieId: TmdbMockPayloads.movieDetails.id,
                rating: 7,
                hasWatched: true
            }
        })
        const res = await getDetails("movies", TmdbMockPayloads.movieDetails.id)
        await prisma.watchListMovie.deleteMany()
        expect(res.status).toBe(200)
        expect(res.body.data.watchlist.movieId).toEqual(wl.movieId)
        expect(res.body.data.watchlist.rating).toBeCloseTo(Number(wl.rating), 4)
        expect(res.body.data.watchlist.hasWatched).toEqual(wl.hasWatched)
    })

    test("saves to db when checking a movie out", async () => {
        const res = await getDetails("movies", TmdbMockPayloads.movieDetails.id)
        expect(res.status).toBe(200)
        const movie = await prisma.movie.findFirst({ where: {id: res.body.data.id } })
        expect(movie?.id).toBe(res.body.data.id)
        expect(movie?.title).toBe(res.body.data.title)
    })

    test("updates db record when checking a movie out", async () => {
        vi.spyOn(Object.getPrototypeOf(tmdb.movies), "details").mockResolvedValueOnce({
            ...TmdbMockPayloads.movieDetails,
            title: "stale"
        })
        
        await getDetails("movies", TmdbMockPayloads.movieDetails.id)
        const staleMovie = await prisma.movie.findFirst({ where: {id: TmdbMockPayloads.movieDetails.id } })
        expect(staleMovie?.title).toBe("stale")

        await getDetails("movies", TmdbMockPayloads.movieDetails.id)
        const newMovie = await prisma.movie.findFirst({ where: {id: TmdbMockPayloads.movieDetails.id } })
        expect(newMovie?.title).not.toBe("stale")
    })
})

describe("series", () => {
    test("returns series details", async () => {
        const res = await getDetails("series", TmdbMockPayloads.seriesDetails.id)
        expect(res.status).toBe(200)
        expect(res.body.data.name).not.toBeUndefined()
    })

    test("returns watchlist property", async () => {
        await getDetails("series", TmdbMockPayloads.seriesDetails.id)
        const wl = await prisma.watchListSeries.create({
            data: {
                userId: user.details.id,
                seriesId: TmdbMockPayloads.seriesDetails.id,
                rating: 7,
                hasWatched: true
            }
        })
        const res = await getDetails("series", TmdbMockPayloads.seriesDetails.id)
        await prisma.watchListSeries.deleteMany()
        expect(res.status).toBe(200)
        expect(res.body.data.watchlist.seriesId).toEqual(wl.seriesId)
        expect(res.body.data.watchlist.rating).toBeCloseTo(Number(wl.rating), 4)
        expect(res.body.data.watchlist.hasWatched).toEqual(wl.hasWatched)
    })

    test("saves to db when checking a series out", async () => {
        const res = await getDetails("series", TmdbMockPayloads.seriesDetails.id)
        expect(res.status).toBe(200)
        const series = await prisma.series.findFirst({ where: {id: res.body.data.id } })
        expect(series?.id).toBe(res.body.data.id)
        expect(series?.name).toBe(res.body.data.name)
    })

    test("updates db record when checking a series out", async () => {
        vi.spyOn(Object.getPrototypeOf(tmdb.tvShows), "details").mockResolvedValueOnce({
            ...TmdbMockPayloads.seriesDetails,
            name: "stale"
        })
    
        await getDetails("series", TmdbMockPayloads.seriesDetails.id)
        const staleSeries = await prisma.series.findFirst({ where: {id: TmdbMockPayloads.seriesDetails.id } })
        expect(staleSeries?.name).toBe("stale")

        await getDetails("series", TmdbMockPayloads.seriesDetails.id)
        const newSeries = await prisma.series.findFirst({ where: {id: TmdbMockPayloads.seriesDetails.id } })
        expect(newSeries?.name).not.toBe("stale")
    })
})