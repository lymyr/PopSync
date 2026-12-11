/*
  Warnings:

  - You are about to drop the `_MovieToWatchGroup` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `_SeriesToWatchGroup` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "_MovieToWatchGroup" DROP CONSTRAINT "_MovieToWatchGroup_A_fkey";

-- DropForeignKey
ALTER TABLE "_MovieToWatchGroup" DROP CONSTRAINT "_MovieToWatchGroup_B_fkey";

-- DropForeignKey
ALTER TABLE "_SeriesToWatchGroup" DROP CONSTRAINT "_SeriesToWatchGroup_A_fkey";

-- DropForeignKey
ALTER TABLE "_SeriesToWatchGroup" DROP CONSTRAINT "_SeriesToWatchGroup_B_fkey";

-- DropTable
DROP TABLE "_MovieToWatchGroup";

-- DropTable
DROP TABLE "_SeriesToWatchGroup";

-- CreateTable
CREATE TABLE "watch_group_movie" (
    "watch_group_id" INTEGER NOT NULL,
    "movie_id" INTEGER NOT NULL,
    "date_added" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "date_updated" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "watch_group_movie_pkey" PRIMARY KEY ("watch_group_id","movie_id")
);

-- CreateTable
CREATE TABLE "watch_group_series" (
    "watch_group_id" INTEGER NOT NULL,
    "series_id" INTEGER NOT NULL,
    "date_added" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "date_updated" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "watch_group_series_pkey" PRIMARY KEY ("watch_group_id","series_id")
);

-- AddForeignKey
ALTER TABLE "watch_group_movie" ADD CONSTRAINT "watch_group_movie_watch_group_id_fkey" FOREIGN KEY ("watch_group_id") REFERENCES "watch_group"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "watch_group_movie" ADD CONSTRAINT "watch_group_movie_movie_id_fkey" FOREIGN KEY ("movie_id") REFERENCES "movie"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "watch_group_series" ADD CONSTRAINT "watch_group_series_watch_group_id_fkey" FOREIGN KEY ("watch_group_id") REFERENCES "watch_group"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "watch_group_series" ADD CONSTRAINT "watch_group_series_series_id_fkey" FOREIGN KEY ("series_id") REFERENCES "series"("id") ON DELETE CASCADE ON UPDATE CASCADE;
