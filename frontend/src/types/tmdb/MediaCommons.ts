export type MediaCommons = {
    id: number;
    overview: string;
    posterPath: string | null;
    backdropPath: string | null;
    voteAverage: string; // number in tmdb, string/decimal from my own db
    status: string;
}