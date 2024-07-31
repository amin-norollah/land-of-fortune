/*
  Warnings:

  - Added the required column `updatedAt` to the `Buildings` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `People` table without a default value. This is not possible if the table is not empty.
  - Added the required column `claim` to the `VillageAttacks` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Buildings" ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL;

-- AlterTable
ALTER TABLE "People" ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL;

-- AlterTable
ALTER TABLE "VillageAttacks" ADD COLUMN     "claim" BOOLEAN NOT NULL;
