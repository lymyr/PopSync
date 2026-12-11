import { prisma } from "../../lib/prisma.ts";

export default async function queryTimeline(viewerId: number, lastReviewId?: number) {
    if (lastReviewId)
        return prisma.review.findMany({
            skip: 1,
            cursor: {
                id: lastReviewId
            },
            take: 20,
            omit: {
                authorId: true
            },
            include: {
                author: {
                    select: {
                        id: true,
                        username: true,
                    }
                }
            },
            where: {
                OR: [ 
                    {isPublic: true},
                    { author: {
                        OR: [
                            { sentConnection: {
                                some: {
                                    receiverId: viewerId,
                                    status: "ACCEPTED"
                                }
                            } },
                            { receivedConnection: {
                                some: {
                                    senderId: viewerId,
                                    status: "ACCEPTED"
                                }
                            } }
                        ]
                    }}
                ]
            },
            orderBy: [
                { dateUpdated: "desc" },
                { dateAdded: "desc" },
                { id: "asc" }
            ]
        })
    else
        return prisma.review.findMany({
            take: 20,
            omit: {
                authorId: true
            },
            include: {
                author: {
                    select: {
                        id: true,
                        username: true,
                    }
                },
            },
            where: {
                OR: [
                    {isPublic: true},
                    { author: {
                        OR: [
                            { sentConnection: {
                                some: {
                                    receiverId: viewerId,
                                    status: "ACCEPTED"
                                }
                            }},
                            { receivedConnection: {
                                some: {
                                    senderId: viewerId,
                                    status: "ACCEPTED"
                                }
                            }}
                        ]
                    }}
                ]
            },
            orderBy: [
                { dateUpdated: "desc" },
                { dateAdded: "desc" },
                { id: "asc" }
            ]
        })
}