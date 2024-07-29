/*
  Warnings:

  - You are about to drop the column `resourceValuesId` on the `BuildingGifts` table. All the data in the column will be lost.
  - You are about to drop the column `resourceValuesId` on the `BuildingReqs` table. All the data in the column will be lost.
  - You are about to drop the column `resourceValuesId` on the `MapTileResources` table. All the data in the column will be lost.
  - You are about to drop the column `resourceValuesId` on the `PeopleReqs` table. All the data in the column will be lost.
  - You are about to drop the `ResourceValues` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `value` to the `Resource` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "BuildingGifts" DROP CONSTRAINT "BuildingGifts_resourceValuesId_fkey";

-- DropForeignKey
ALTER TABLE "BuildingReqs" DROP CONSTRAINT "BuildingReqs_resourceValuesId_fkey";

-- DropForeignKey
ALTER TABLE "MapTileResources" DROP CONSTRAINT "MapTileResources_resourceValuesId_fkey";

-- DropForeignKey
ALTER TABLE "PeopleReqs" DROP CONSTRAINT "PeopleReqs_resourceValuesId_fkey";

-- DropForeignKey
ALTER TABLE "ResourceValues" DROP CONSTRAINT "ResourceValues_resourceId_fkey";

-- AlterTable
ALTER TABLE "BuildingGifts" DROP COLUMN "resourceValuesId";

-- AlterTable
ALTER TABLE "BuildingReqs" DROP COLUMN "resourceValuesId";

-- AlterTable
ALTER TABLE "MapTileResources" DROP COLUMN "resourceValuesId";

-- AlterTable
ALTER TABLE "PeopleReqs" DROP COLUMN "resourceValuesId";

-- AlterTable
ALTER TABLE "Resource" ADD COLUMN     "value" INTEGER NOT NULL;

-- DropTable
DROP TABLE "ResourceValues";
