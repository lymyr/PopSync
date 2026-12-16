import { afterAll, beforeAll, describe, expect, test } from "vitest"
import { testUserGen, type TestUser } from "../../utils/userGeneration.ts"
import { prisma } from "../../../lib/prisma.ts"
import type { Movie, Series } from "../../../../generated/prisma/client.ts"
import type { JsonValue, WatchListMovieCreateManyInput, WatchListSeriesCreateManyInput } from "../../../../generated/prisma/internal/prismaNamespace.ts"

let users: TestUser[]
let series: Series[]
let movies: Movie[]

beforeAll(async () => {
    users = await testUserGen(4)

    interface cSeries extends Omit<Series, "voteAverage"> {
        seasons: NonNullable<JsonValue>
        voteAverage: number
    }

    interface cMovie extends Omit<Movie, "voteAverage"> {
        voteAverage: number
    }

    const seriesArr: cSeries[] = []
    const moviesArr: cMovie[] = []
    for (let i = 0; i < 26; i++) {
        seriesArr.push({
            id: i,
            name: `boliad's series`,
            originalName: `"quoted" ${i}" original series`,
            overview: `series ${i} overview`,
            posterPath: null,
            backdropPath: null,
            firstAirDate: "",
            lastAirDate: null,
            voteAverage: 5.67,
            status: "",
            seasons: "",
            inProduction: false
        })

        moviesArr.push({
            id: i,
            title: `bread's movie`,
            originalTitle: `quotes "all day" ${i} original`,
            overview: `movie ${i} overview`,
            posterPath: null,
            backdropPath: null,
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

    const watchlistMovieTasks: WatchListMovieCreateManyInput[] = []
    movies.forEach((movie, mI) => {
        users.forEach((user, uI) => {
            // BOOKMARK-CHECKS
            // 2nd user, first 3 movies are not in their watchlist
            // current user only has the last 5 movies in their watchlist
            // one movie is not included in anyone's watchlist
            if (!(uI == 1 && mI < 3) && !(uI === 0 && mI < 20) && (mI != movies.length-1))
                watchlistMovieTasks.push({
                    userId: user.details.id,
                    movieId: movie.id,
                    status: 
                        uI == 0 ? "IN_PROGRESS" :
                        mI%4 == 0 ? "DROPPED" :
                        mI%3 == 0 ? "IN_PROGRESS" :
                        mI%2 == 0 ? "PLANNED" : "WATCHED",
                    rating: mI%2 == 0 ? null : uI+1,
                })
        })
    })

    const watchlistSeriesTask: WatchListSeriesCreateManyInput[] = []
    series.forEach((s, sI) => {
        // BOOKMARK-CHECKS
        users.forEach((user, uI) => {
            if (!(uI == 1 && sI < 3) && !(uI === 0 && sI < 20) && (sI != series.length - 1))
                watchlistSeriesTask.push({
                    userId: user.details.id,
                    seriesId: s.id,
                    status: 
                        uI == 0 ? "WATCHED" :
                        sI%4 == 0 ? "DROPPED" :
                        sI%3 == 0 ? "IN_PROGRESS" :
                        sI%2 == 0 ? "PLANNED" : "WATCHED",
                    rating: sI%2 == 0 ? null : uI+1,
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

test("compare watchlist", async () => {
    const res = await users[0]?.agent.get(`/v1/users/${users[1]?.details.id}/watchlist`)
    // checks if all users are included in a watchlist even if a user agent doesnt have the media in their watchlist
    expect(res?.body.data.movies[0].users).toEqual(expect.any(Array))
    expect(res?.body.data.series[0].users).toEqual(expect.any(Array))
    expect(res?.body.data.movies[0].users).toHaveLength(2)
    expect(res?.body.data.series[0].users).toHaveLength(2)
    // ratings are equal to index+1 of users
    expect(res?.body.data.movies[0].users[0].rating).toBeNull()
    expect(res?.body.data.movies[0].users[1].rating).toBe(2)

    const movies = res?.body.data.movies
    const series = res?.body.data.series
    expect(movies).toHaveLength(20)
    expect(series).toHaveLength(20)
    const searchParam = new URLSearchParams([
        ["lastMovieId", movies[movies.length-1].id],
        ["lastSeriesId", series[series.length-1].id]
    ])

    // see 'BOOKMARK-CHECKS' for reference in this file
    // checks if it only includes media from a user's watchlist
    movies.forEach((movie: any) => {
        expect(movie.id).not.toBe(0)
        expect(movie.id).not.toBe(1)
        expect(movie.id).not.toBe(2)
    })
    series.forEach((s: any) => {
        expect(s.id).not.toBe(0)
        expect(s.id).not.toBe(1)
        expect(s.id).not.toBe(2)
    })

    // checks if it gets the last 2 movies and series, not including the last piece of media (see 'BOOKMARK-CHECKS')
    const paginatedRes = await users[0]?.agent.get(`/v1/users/${users[1]?.details.id}/watchlist?${searchParam.toString()}`)
    expect(paginatedRes?.body.data.movies).toHaveLength(2)
    expect(paginatedRes?.body.data.series).toHaveLength(2)
    paginatedRes?.body.data.movies.forEach((movie: any) => {
        expect(movies).toEqual(expect.not.arrayContaining([movie]))
    })
    paginatedRes?.body.data.series.forEach((paginatedSeries: any) => {
        expect(series).toEqual(expect.not.arrayContaining([paginatedSeries]))
    })
})

describe("unauthorized", () => {
    test("watchlist retrieval with no connection", async () => {
        const res = await users[0]?.agent.get(`/v1/users/${users[3]?.details.id}/watchlist`)
        expect(res?.status).toBe(403)
    })

    test("retrieves watchlist with pending connection", async () => {
        const res = await users[0]?.agent.get(`/v1/users/${users[2]?.details.id}/watchlist`)
        expect(res?.status).toBe(403)
    })
})

test("search by title", async () => {
    const search = new URLSearchParams([["search", `20" original`]])
    const resSeries = await users[0]?.agent.get(`/v1/users/${users[1]?.details.id}/watchlist?${search.toString()}`)
    expect(resSeries?.body.data.series).toHaveLength(1)
    expect(resSeries?.body.data.movies).toHaveLength(0)
    expect(resSeries?.body.data.series[0].originalName).toBe(`"quoted" 20" original series`)

    search.set("search", `"all day" 20`)

    const resMovie = await users[0]?.agent.get(`/v1/users/${users[1]?.details.id}/watchlist?${search.toString()}`)
    expect(resMovie?.body.data.series).toHaveLength(0)
    expect(resMovie?.body.data.movies).toHaveLength(1)
    expect(resMovie?.body.data.movies[0].originalTitle).toBe(`quotes "all day" 20 original`)
})


describe("watchlist filter", () => {
    test("filters on planned", async () => {
        const params = new URLSearchParams({status: "planned"})
        const res = await users[0]?.agent.get(`/v1/users/${users[1]?.details.id}/watchlist?${params.toString()}`)
        expect(res?.status).toBe(200)

        const [movie, series] = await Promise.all([
            prisma.watchListMovie.findMany({where: {status: "PLANNED", userId: users[1]?.details.id as number}}),
            prisma.watchListSeries.findMany({where: {status: "PLANNED", userId: users[1]?.details.id as number}})
        ])
        expect(res?.body.data.movies.map((m: Movie) => m.id).sort()).toEqual(movie.map(m => m.movieId).sort())
        expect(res?.body.data.series.map((s: Series) => s.id).sort()).toEqual(series.map(s => s.seriesId).sort())
    })

    test("filters on watched", async () => {
        const params = new URLSearchParams({status: "watched"})
        const res = await users[0]?.agent.get(`/v1/users/${users[1]?.details.id}/watchlist?${params.toString()}`)
        expect(res?.status).toBe(200)

        const [movie, series] = await Promise.all([
            prisma.watchListMovie.findMany({where: {status: "WATCHED", userId: users[1]?.details.id as number}}),
            prisma.watchListSeries.findMany({where: {status: "WATCHED", userId: users[1]?.details.id as number}})
        ])

        expect(res?.body.data.movies.map((m: Movie) => m.id).sort()).toEqual(movie.map(m => m.movieId).sort())
        expect(res?.body.data.series.map((s: Series) => s.id).sort()).toEqual(series.map(s => s.seriesId).sort())
    })

    test("filters on dropped", async () => {
        const params = new URLSearchParams({status: "dropped"})
        const res = await users[0]?.agent.get(`/v1/users/${users[1]?.details.id}/watchlist?${params.toString()}`)
        expect(res?.status).toBe(200)

        const [movie, series] = await Promise.all([
            prisma.watchListMovie.findMany({where: {status: "DROPPED", userId: users[1]?.details.id as number}}),
            prisma.watchListSeries.findMany({where: {status: "DROPPED", userId: users[1]?.details.id as number}})
        ])
        expect(res?.body.data.movies.map((m: Movie) => m.id).sort()).toEqual(movie.map(m => m.movieId).sort())
        expect(res?.body.data.series.map((s: Series) => s.id).sort()).toEqual(series.map(s => s.seriesId).sort())
    })

    test("filters on in_progress", async () => {
        const params = new URLSearchParams({status: "in_progress"})
        const res = await users[0]?.agent.get(`/v1/users/${users[1]?.details.id}/watchlist?${params.toString()}`)
        expect(res?.status).toBe(200)

        const [movie, series] = await Promise.all([
            prisma.watchListMovie.findMany({where: {status: "IN_PROGRESS", userId: users[1]?.details.id as number}}),
            prisma.watchListSeries.findMany({where: {status: "IN_PROGRESS", userId: users[1]?.details.id as number}})
        ])
        expect(res?.body.data.movies.map((m: Movie) => m.id).sort()).toEqual(movie.map(m => m.movieId).sort())
        expect(res?.body.data.series.map((s: Series) => s.id).sort()).toEqual(series.map(s => s.seriesId).sort())
    })
})