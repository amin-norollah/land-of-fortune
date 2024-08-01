/*
  Warnings:

  - You are about to drop the column `trapes` on the `Villages` table. All the data in the column will be lost.
  - Added the required column `traps` to the `Villages` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Villages" DROP COLUMN "trapes",
ADD COLUMN     "traps" INTEGER NOT NULL;
