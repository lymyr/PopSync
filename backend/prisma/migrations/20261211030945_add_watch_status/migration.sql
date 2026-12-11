/*
  Warnings:

  - You are about to drop the column `has_watched` on the `watchlist_movie` table. All the data in the column will be lost.
  - You are about to drop the column `has_watched` on the `watchlist_series` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "watch_status" AS ENUM ('planned', 'in_progress', 'dropped', 'watched');

-- AlterTable
ALTER TABLE "watch_group_movie" ADD COLUMN     "status" "watch_status" NOT NULL DEFAULT 'planned';

-- AlterTable
ALTER TABLE "watch_group_series" ADD COLUMN     "status" "watch_status" NOT NULL DEFAULT 'planned';

-- AlterTable
ALTER TABLE "watchlist_movie" DROP COLUMN "has_watched",
ADD COLUMN     "status" "watch_status" NOT NULL DEFAULT 'planned',
ADD CONSTRAINT Larp_Error CHECK ("status" = 'planned' AND rating IS NULL OR "status" != 'planned');

-- AlterTable
ALTER TABLE "watchlist_series" DROP COLUMN "has_watched",
ADD COLUMN     "status" "watch_status" NOT NULL DEFAULT 'planned',
ADD CONSTRAINT Larp_Error CHECK ("status" = 'planned' AND rating IS NULL OR "status" != 'planned');
