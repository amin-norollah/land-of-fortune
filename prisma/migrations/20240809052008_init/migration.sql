/*
  Warnings:

  - You are about to drop the column `coordinate` on the `MapTiles` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[mapTileId]` on the table `MapConquers` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `code` to the `MapTiles` table without a default value. This is not possible if the table is not empty.
  - Added the required column `extra` to the `MapTiles` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "MapTiles" DROP COLUMN "coordinate",
ADD COLUMN     "code" TEXT NOT NULL,
ADD COLUMN     "extra" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "MapConquers_mapTileId_key" ON "MapConquers"("mapTileId");
