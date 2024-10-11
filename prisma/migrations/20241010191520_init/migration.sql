/*
  Warnings:

  - You are about to drop the column `consume` on the `Resource` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Resource" DROP COLUMN "consume",
ADD COLUMN     "consumptionId" INTEGER;

-- CreateTable
CREATE TABLE "ResourceConsumption" (
    "id" SERIAL NOT NULL,
    "value" INTEGER NOT NULL,

    CONSTRAINT "ResourceConsumption_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "Resource" ADD CONSTRAINT "Resource_consumptionId_fkey" FOREIGN KEY ("consumptionId") REFERENCES "ResourceConsumption"("id") ON DELETE SET NULL ON UPDATE CASCADE;
