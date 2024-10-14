/*
  Warnings:

  - You are about to alter the column `count` on the `Score` table. The data in that column could be lost. The data in that column will be cast from `Integer` to `SmallInt`.

*/
-- AlterTable
ALTER TABLE "Score" ALTER COLUMN "attack" SET DATA TYPE DOUBLE PRECISION,
ALTER COLUMN "defense" SET DATA TYPE DOUBLE PRECISION,
ALTER COLUMN "count" SET DATA TYPE SMALLINT;
