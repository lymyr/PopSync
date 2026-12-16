/*
  Warnings:

  - Added the required column `status` to the `movie` table without a default value. This is not possible if the table is not empty.
  - Added the required column `in_production` to the `series` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "movie" ADD COLUMN     "status" TEXT NOT NULL,
ALTER COLUMN "poster_path" DROP NOT NULL,
ALTER COLUMN "backdrop_path" DROP NOT NULL;

-- AlterTable
ALTER TABLE "series" ADD COLUMN     "in_production" BOOLEAN NOT NULL,
ADD COLUMN     "last_air_date" TEXT,
ALTER COLUMN "poster_path" DROP NOT NULL,
ALTER COLUMN "backdrop_path" DROP NOT NULL;
