-- CreateEnum
CREATE TYPE "MapTileUpgradeTypes" AS ENUM ('forestry', 'mining', 'agriculture', 'fishing', 'outpost_1', 'outpost_2', 'outpost_3', 'outpost_4');

-- CreateEnum
CREATE TYPE "AttackType" AS ENUM ('capture', 'destroy', 'raiding');

-- CreateTable
CREATE TABLE "Users" (
    "id" TEXT NOT NULL,
    "status" BOOLEAN NOT NULL,
    "telegramId" BIGINT NOT NULL,
    "telegramQueryId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "password" TEXT,
    "coordinate" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UsersConfig" (
    "id" SERIAL NOT NULL,
    "prefix" TEXT NOT NULL,
    "image" TEXT NOT NULL,
    "level" INTEGER NOT NULL,
    "lang" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "happiness" INTEGER NOT NULL,
    "conquered" INTEGER NOT NULL,
    "usersId" TEXT NOT NULL,

    CONSTRAINT "UsersConfig_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Scores" (
    "id" SERIAL NOT NULL,
    "rank" INTEGER NOT NULL,
    "attack" INTEGER NOT NULL,
    "defense" INTEGER NOT NULL,
    "usersConfigId" INTEGER NOT NULL,

    CONSTRAINT "Scores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Friends" (
    "id" SERIAL NOT NULL,
    "rate" INTEGER NOT NULL,
    "usersConfigId" INTEGER NOT NULL,
    "refUsersConfigId" INTEGER NOT NULL,

    CONSTRAINT "Friends_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Coin" (
    "id" SERIAL NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "rate" DOUBLE PRECISION NOT NULL,
    "extra" DOUBLE PRECISION NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "usersConfigId" INTEGER NOT NULL,

    CONSTRAINT "Coin_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Resource" (
    "id" SERIAL NOT NULL,
    "amount" INTEGER NOT NULL,
    "rate" INTEGER NOT NULL,
    "maximum" INTEGER NOT NULL,
    "price" DOUBLE PRECISION NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "resourceTypesId" INTEGER NOT NULL,
    "usersConfigId" INTEGER NOT NULL,

    CONSTRAINT "Resource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResourceTypes" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "ResourceTypes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Tasks" (
    "id" SERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "value" TEXT,
    "link" TEXT,
    "command" TEXT NOT NULL,
    "time" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Tasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserTasks" (
    "id" SERIAL NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "usersId" TEXT NOT NULL,
    "tasksId" INTEGER NOT NULL,
    "usersConfigId" INTEGER NOT NULL,

    CONSTRAINT "UserTasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Villages" (
    "id" SERIAL NOT NULL,
    "mapId" INTEGER NOT NULL,
    "coordinate" TEXT NOT NULL,
    "tileId" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "capital" BOOLEAN NOT NULL,
    "level" INTEGER NOT NULL,
    "defense" INTEGER NOT NULL,
    "traps" INTEGER NOT NULL,
    "peopleRate" INTEGER NOT NULL,
    "maxPeople" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "usersConfigId" INTEGER,

    CONSTRAINT "Villages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "People" (
    "id" SERIAL NOT NULL,
    "amount" INTEGER NOT NULL,
    "block" INTEGER NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "peopleTypesId" INTEGER NOT NULL,
    "villageId" INTEGER NOT NULL,

    CONSTRAINT "People_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PeopleQueue" (
    "id" SERIAL NOT NULL,
    "num" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "peopleId" INTEGER NOT NULL,
    "peopleTypesId" INTEGER NOT NULL,
    "villageId" INTEGER NOT NULL,

    CONSTRAINT "PeopleQueue_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PeopleTypes" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "type" BOOLEAN NOT NULL,
    "attack" INTEGER NOT NULL,
    "defense" INTEGER NOT NULL,
    "speed" INTEGER NOT NULL,
    "time" INTEGER NOT NULL,
    "food" INTEGER NOT NULL,

    CONSTRAINT "PeopleTypes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PeopleReqs" (
    "id" SERIAL NOT NULL,
    "value" INTEGER NOT NULL,
    "type" TEXT NOT NULL,
    "peopleTypesId" INTEGER NOT NULL,
    "resourceTypesId" INTEGER,
    "buildingTypesId" INTEGER,

    CONSTRAINT "PeopleReqs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Buildings" (
    "id" SERIAL NOT NULL,
    "level" INTEGER NOT NULL,
    "buildingTypeId" INTEGER NOT NULL,
    "villageId" INTEGER NOT NULL,

    CONSTRAINT "Buildings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BuildingUpdate" (
    "id" SERIAL NOT NULL,
    "finishAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "buildingId" INTEGER NOT NULL,

    CONSTRAINT "BuildingUpdate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BuildingTypes" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "time" INTEGER NOT NULL,

    CONSTRAINT "BuildingTypes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BuildingReqs" (
    "id" SERIAL NOT NULL,
    "value" INTEGER NOT NULL,
    "type" TEXT NOT NULL,
    "buildingTypesId" INTEGER NOT NULL,
    "resourceTypesId" INTEGER,
    "peopleTypesId" INTEGER,

    CONSTRAINT "BuildingReqs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BuildingGifts" (
    "id" SERIAL NOT NULL,
    "value" INTEGER NOT NULL,
    "type" TEXT NOT NULL,
    "buildingTypesId" INTEGER NOT NULL,
    "resourceTypesId" INTEGER,
    "peopleTypesId" INTEGER,

    CONSTRAINT "BuildingGifts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Countries" (
    "id" SERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "level" INTEGER NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ownerId" INTEGER NOT NULL,

    CONSTRAINT "Countries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CountryUsers" (
    "id" SERIAL NOT NULL,
    "countryId" INTEGER NOT NULL,
    "usersConfigId" INTEGER NOT NULL,

    CONSTRAINT "CountryUsers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Maps" (
    "id" SERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL,
    "radius" INTEGER NOT NULL,
    "maxRadius" INTEGER NOT NULL,
    "nextCoordinate" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Maps_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MapBlocks" (
    "coordinate" TEXT NOT NULL,
    "tiles" BYTEA NOT NULL,
    "mapId" INTEGER NOT NULL,

    CONSTRAINT "MapBlocks_pkey" PRIMARY KEY ("coordinate")
);

-- CreateTable
CREATE TABLE "MapTileUpgradeQueue" (
    "id" SERIAL NOT NULL,
    "mapId" INTEGER NOT NULL,
    "coordinate" TEXT NOT NULL,
    "tileId" INTEGER NOT NULL,
    "userConfigId" INTEGER NOT NULL,
    "type" TEXT NOT NULL,
    "finishAt" TIMESTAMP(3) NOT NULL,
    "benefitsId" INTEGER NOT NULL,

    CONSTRAINT "MapTileUpgradeQueue_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MapTileUpgradeBenefits" (
    "id" SERIAL NOT NULL,
    "name" "MapTileUpgradeTypes" NOT NULL,
    "factor" DOUBLE PRECISION NOT NULL,
    "min" INTEGER NOT NULL,
    "price" INTEGER NOT NULL,
    "time" INTEGER NOT NULL,
    "defense" INTEGER NOT NULL,

    CONSTRAINT "MapTileUpgradeBenefits_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Attacks" (
    "id" SERIAL NOT NULL,
    "finishedAt" TIMESTAMP(3) NOT NULL,
    "createAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "type" "AttackType" NOT NULL,
    "mapId" INTEGER NOT NULL,
    "coordinate" TEXT NOT NULL,
    "tileId" INTEGER NOT NULL,
    "srcVillageId" INTEGER NOT NULL,
    "destVillageId" INTEGER,
    "srcUserConfigId" INTEGER NOT NULL,
    "desUserConfigId" INTEGER NOT NULL,

    CONSTRAINT "Attacks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AttackPeople" (
    "id" SERIAL NOT NULL,
    "num" INTEGER NOT NULL,
    "peopleId" INTEGER NOT NULL,
    "villageAttackId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AttackPeople_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BattleReports" (
    "id" SERIAL NOT NULL,
    "claim" BOOLEAN NOT NULL,
    "report" TEXT NOT NULL,
    "mapId" INTEGER NOT NULL,
    "coordinate" TEXT NOT NULL,
    "tileId" INTEGER NOT NULL,
    "srcUserConfigId" INTEGER NOT NULL,
    "desUserConfigId" INTEGER NOT NULL,

    CONSTRAINT "BattleReports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Royals" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "sex" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "royality" INTEGER NOT NULL,
    "age" INTEGER NOT NULL,
    "honors" INTEGER NOT NULL,
    "block" BOOLEAN NOT NULL,
    "usersConfigId" INTEGER NOT NULL,
    "fatherId" INTEGER,
    "motherId" INTEGER,

    CONSTRAINT "Royals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RoyalUpdates" (
    "id" SERIAL NOT NULL,
    "finishAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "royalId" INTEGER NOT NULL,

    CONSTRAINT "RoyalUpdates_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "UsersConfig_usersId_key" ON "UsersConfig"("usersId");

-- CreateIndex
CREATE UNIQUE INDEX "Scores_usersConfigId_key" ON "Scores"("usersConfigId");

-- CreateIndex
CREATE UNIQUE INDEX "Friends_usersConfigId_key" ON "Friends"("usersConfigId");

-- CreateIndex
CREATE UNIQUE INDEX "Friends_refUsersConfigId_key" ON "Friends"("refUsersConfigId");

-- CreateIndex
CREATE UNIQUE INDEX "Coin_usersConfigId_key" ON "Coin"("usersConfigId");

-- CreateIndex
CREATE UNIQUE INDEX "PeopleQueue_peopleId_key" ON "PeopleQueue"("peopleId");

-- CreateIndex
CREATE UNIQUE INDEX "PeopleQueue_villageId_key" ON "PeopleQueue"("villageId");

-- CreateIndex
CREATE UNIQUE INDEX "BuildingUpdate_buildingId_key" ON "BuildingUpdate"("buildingId");

-- CreateIndex
CREATE UNIQUE INDEX "MapTileUpgradeQueue_benefitsId_key" ON "MapTileUpgradeQueue"("benefitsId");

-- CreateIndex
CREATE UNIQUE INDEX "RoyalUpdates_royalId_key" ON "RoyalUpdates"("royalId");

-- AddForeignKey
ALTER TABLE "UsersConfig" ADD CONSTRAINT "UsersConfig_usersId_fkey" FOREIGN KEY ("usersId") REFERENCES "Users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Scores" ADD CONSTRAINT "Scores_usersConfigId_fkey" FOREIGN KEY ("usersConfigId") REFERENCES "UsersConfig"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Friends" ADD CONSTRAINT "Friends_usersConfigId_fkey" FOREIGN KEY ("usersConfigId") REFERENCES "UsersConfig"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Friends" ADD CONSTRAINT "Friends_refUsersConfigId_fkey" FOREIGN KEY ("refUsersConfigId") REFERENCES "UsersConfig"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Coin" ADD CONSTRAINT "Coin_usersConfigId_fkey" FOREIGN KEY ("usersConfigId") REFERENCES "UsersConfig"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Resource" ADD CONSTRAINT "Resource_resourceTypesId_fkey" FOREIGN KEY ("resourceTypesId") REFERENCES "ResourceTypes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Resource" ADD CONSTRAINT "Resource_usersConfigId_fkey" FOREIGN KEY ("usersConfigId") REFERENCES "UsersConfig"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserTasks" ADD CONSTRAINT "UserTasks_tasksId_fkey" FOREIGN KEY ("tasksId") REFERENCES "Tasks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserTasks" ADD CONSTRAINT "UserTasks_usersConfigId_fkey" FOREIGN KEY ("usersConfigId") REFERENCES "UsersConfig"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Villages" ADD CONSTRAINT "Villages_usersConfigId_fkey" FOREIGN KEY ("usersConfigId") REFERENCES "UsersConfig"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "People" ADD CONSTRAINT "People_peopleTypesId_fkey" FOREIGN KEY ("peopleTypesId") REFERENCES "PeopleTypes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "People" ADD CONSTRAINT "People_villageId_fkey" FOREIGN KEY ("villageId") REFERENCES "Villages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PeopleQueue" ADD CONSTRAINT "PeopleQueue_peopleId_fkey" FOREIGN KEY ("peopleId") REFERENCES "People"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PeopleQueue" ADD CONSTRAINT "PeopleQueue_peopleTypesId_fkey" FOREIGN KEY ("peopleTypesId") REFERENCES "PeopleTypes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PeopleQueue" ADD CONSTRAINT "PeopleQueue_villageId_fkey" FOREIGN KEY ("villageId") REFERENCES "Villages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PeopleReqs" ADD CONSTRAINT "PeopleReqs_peopleTypesId_fkey" FOREIGN KEY ("peopleTypesId") REFERENCES "PeopleTypes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PeopleReqs" ADD CONSTRAINT "PeopleReqs_resourceTypesId_fkey" FOREIGN KEY ("resourceTypesId") REFERENCES "ResourceTypes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PeopleReqs" ADD CONSTRAINT "PeopleReqs_buildingTypesId_fkey" FOREIGN KEY ("buildingTypesId") REFERENCES "BuildingTypes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Buildings" ADD CONSTRAINT "Buildings_buildingTypeId_fkey" FOREIGN KEY ("buildingTypeId") REFERENCES "BuildingTypes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Buildings" ADD CONSTRAINT "Buildings_villageId_fkey" FOREIGN KEY ("villageId") REFERENCES "Villages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BuildingUpdate" ADD CONSTRAINT "BuildingUpdate_buildingId_fkey" FOREIGN KEY ("buildingId") REFERENCES "Buildings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BuildingReqs" ADD CONSTRAINT "BuildingReqs_buildingTypesId_fkey" FOREIGN KEY ("buildingTypesId") REFERENCES "BuildingTypes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BuildingReqs" ADD CONSTRAINT "BuildingReqs_resourceTypesId_fkey" FOREIGN KEY ("resourceTypesId") REFERENCES "ResourceTypes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BuildingReqs" ADD CONSTRAINT "BuildingReqs_peopleTypesId_fkey" FOREIGN KEY ("peopleTypesId") REFERENCES "PeopleTypes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BuildingGifts" ADD CONSTRAINT "BuildingGifts_buildingTypesId_fkey" FOREIGN KEY ("buildingTypesId") REFERENCES "BuildingTypes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BuildingGifts" ADD CONSTRAINT "BuildingGifts_resourceTypesId_fkey" FOREIGN KEY ("resourceTypesId") REFERENCES "ResourceTypes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BuildingGifts" ADD CONSTRAINT "BuildingGifts_peopleTypesId_fkey" FOREIGN KEY ("peopleTypesId") REFERENCES "PeopleTypes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Countries" ADD CONSTRAINT "Countries_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "UsersConfig"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CountryUsers" ADD CONSTRAINT "CountryUsers_countryId_fkey" FOREIGN KEY ("countryId") REFERENCES "Countries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CountryUsers" ADD CONSTRAINT "CountryUsers_usersConfigId_fkey" FOREIGN KEY ("usersConfigId") REFERENCES "UsersConfig"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MapBlocks" ADD CONSTRAINT "MapBlocks_mapId_fkey" FOREIGN KEY ("mapId") REFERENCES "Maps"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MapTileUpgradeQueue" ADD CONSTRAINT "MapTileUpgradeQueue_benefitsId_fkey" FOREIGN KEY ("benefitsId") REFERENCES "MapTileUpgradeBenefits"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Attacks" ADD CONSTRAINT "Attacks_srcVillageId_fkey" FOREIGN KEY ("srcVillageId") REFERENCES "Villages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Attacks" ADD CONSTRAINT "Attacks_destVillageId_fkey" FOREIGN KEY ("destVillageId") REFERENCES "Villages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Attacks" ADD CONSTRAINT "Attacks_srcUserConfigId_fkey" FOREIGN KEY ("srcUserConfigId") REFERENCES "UsersConfig"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Attacks" ADD CONSTRAINT "Attacks_desUserConfigId_fkey" FOREIGN KEY ("desUserConfigId") REFERENCES "UsersConfig"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AttackPeople" ADD CONSTRAINT "AttackPeople_peopleId_fkey" FOREIGN KEY ("peopleId") REFERENCES "People"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AttackPeople" ADD CONSTRAINT "AttackPeople_villageAttackId_fkey" FOREIGN KEY ("villageAttackId") REFERENCES "Attacks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BattleReports" ADD CONSTRAINT "BattleReports_srcUserConfigId_fkey" FOREIGN KEY ("srcUserConfigId") REFERENCES "UsersConfig"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BattleReports" ADD CONSTRAINT "BattleReports_desUserConfigId_fkey" FOREIGN KEY ("desUserConfigId") REFERENCES "UsersConfig"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Royals" ADD CONSTRAINT "Royals_usersConfigId_fkey" FOREIGN KEY ("usersConfigId") REFERENCES "UsersConfig"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoyalUpdates" ADD CONSTRAINT "RoyalUpdates_royalId_fkey" FOREIGN KEY ("royalId") REFERENCES "Royals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
