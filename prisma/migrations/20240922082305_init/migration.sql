/*
  Warnings:

  - You are about to drop the column `coordinate` on the `BattleNews` table. All the data in the column will be lost.
  - Added the required column `coordinateX` to the `BattleNews` table without a default value. This is not possible if the table is not empty.
  - Added the required column `coordinateY` to the `BattleNews` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "BattleNews_createAt_coordinate_idx";

-- AlterTable
ALTER TABLE "BattleNews" DROP COLUMN "coordinate",
ADD COLUMN     "coordinateX" SMALLINT NOT NULL,
ADD COLUMN     "coordinateY" SMALLINT NOT NULL;

-- CreateIndex
CREATE INDEX "BattleNews_createAt_idx" ON "BattleNews"("createAt");

-- CreateIndex
CREATE INDEX "BattleNews_coordinateX_coordinateY_idx" ON "BattleNews"("coordinateX", "coordinateY");

-- CreateIndex
CREATE INDEX "Scores_rank_idx" ON "Scores"("rank");
