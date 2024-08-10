/*
  Warnings:

  - You are about to drop the column `value` on the `MapTileResources` table. All the data in the column will be lost.
  - Added the required column `rate` to the `MapTileResources` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "MapTileResources" DROP COLUMN "value",
ADD COLUMN     "rate" TEXT NOT NULL;
