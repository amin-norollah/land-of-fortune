/*
  Warnings:

  - Added the required column `coordinate` to the `MapTiles` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "MapTiles" ADD COLUMN     "coordinate" TEXT NOT NULL;
