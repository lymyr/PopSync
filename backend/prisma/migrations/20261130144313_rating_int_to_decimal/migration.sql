/*
  Warnings:

  - You are about to alter the column `rating` on the `review` table. The data in that column could be lost. The data in that column will be cast from `Integer` to `Decimal(6,4)`.
  - You are about to alter the column `rating` on the `watchlist_movie` table. The data in that column could be lost. The data in that column will be cast from `Integer` to `Decimal(6,4)`.
  - You are about to alter the column `rating` on the `watchlist_series` table. The data in that column could be lost. The data in that column will be cast from `Integer` to `Decimal(6,4)`.

*/
-- AlterTable
ALTER TABLE "review" ALTER COLUMN "rating" SET DATA TYPE DECIMAL(6,4);

-- AlterTable
ALTER TABLE "watchlist_movie" ALTER COLUMN "rating" SET DATA TYPE DECIMAL(6,4);

-- AlterTable
ALTER TABLE "watchlist_series" ALTER COLUMN "rating" SET DATA TYPE DECIMAL(6,4);
