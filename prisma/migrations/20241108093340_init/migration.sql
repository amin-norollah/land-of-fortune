-- CreateEnum
CREATE TYPE "SignupSourceType" AS ENUM ('own', 'google', 'telegram');

-- CreateEnum
CREATE TYPE "TaskCommands" AS ENUM ('social_media', 'referral', 'tutorial', 'game');

-- CreateEnum
CREATE TYPE "MapTileUpgradeTypes" AS ENUM ('forestry', 'mining', 'agriculture', 'fishing', 'outpost_1', 'outpost_2', 'outpost_3', 'outpost_4');

-- CreateEnum
CREATE TYPE "AttackType" AS ENUM ('capture', 'destroy', 'raiding');

-- CreateEnum
CREATE TYPE "SquadRoles" AS ENUM ('leader', 'officer', 'member', 'observer');

-- CreateEnum
CREATE TYPE "SquadRequestStatus" AS ENUM ('pending', 'rejected');

-- CreateEnum
CREATE TYPE "SquadPolicyType" AS ENUM ('attack', 'defence', 'resource');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "type" "SignupSourceType" NOT NULL,
    "status" BOOLEAN NOT NULL,
    "verify" BOOLEAN NOT NULL,
    "email" TEXT,
    "password" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserTelegram" (
    "userId" TEXT NOT NULL,
    "telId" TEXT NOT NULL,
    "telPremium" BOOLEAN NOT NULL,
    "username" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "UserSecret" (
    "userId" TEXT NOT NULL,
    "authToken" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL
);

-- CreateTable
CREATE TABLE "UserConfig" (
    "id" SERIAL NOT NULL,
    "prefix" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "image" TEXT NOT NULL,
    "level" SMALLINT NOT NULL,
    "progress" SMALLINT NOT NULL,
    "lang" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "happiness" SMALLINT NOT NULL,
    "conquered" SMALLINT NOT NULL,
    "lastTryChance" TIMESTAMP(3),
    "userId" TEXT NOT NULL,

    CONSTRAINT "UserConfig_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserNotification" (
    "id" SERIAL NOT NULL,
    "count" INTEGER NOT NULL,
    "lastCheck" TIMESTAMP(3) NOT NULL,
    "usersConfigId" INTEGER NOT NULL,

    CONSTRAINT "UserNotification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Score" (
    "id" SERIAL NOT NULL,
    "rank" INTEGER NOT NULL,
    "attack" DOUBLE PRECISION NOT NULL,
    "defense" DOUBLE PRECISION NOT NULL,
    "count" SMALLINT NOT NULL,
    "usersConfigId" INTEGER NOT NULL,

    CONSTRAINT "Score_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Friend" (
    "id" SERIAL NOT NULL,
    "rate" INTEGER NOT NULL,
    "usersConfigId" INTEGER NOT NULL,
    "refUsersConfigId" INTEGER NOT NULL,

    CONSTRAINT "Friend_pkey" PRIMARY KEY ("id")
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
    "consumptionId" INTEGER,

    CONSTRAINT "Resource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResourceTypes" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "ResourceTypes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResourceConsumption" (
    "id" SERIAL NOT NULL,
    "value" INTEGER NOT NULL,

    CONSTRAINT "ResourceConsumption_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Tasks" (
    "id" SERIAL NOT NULL,
    "command" "TaskCommands" NOT NULL,
    "image" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "check" BOOLEAN NOT NULL,
    "reward" INTEGER NOT NULL,
    "link" TEXT,
    "condition" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Tasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserTasks" (
    "id" SERIAL NOT NULL,
    "finishedAt" TIMESTAMP(3) NOT NULL,
    "tasksId" INTEGER NOT NULL,
    "usersConfigId" INTEGER NOT NULL,

    CONSTRAINT "UserTasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserTasksCompleted" (
    "id" SERIAL NOT NULL,
    "tasks" TEXT NOT NULL,
    "usersConfigId" INTEGER NOT NULL,

    CONSTRAINT "UserTasksCompleted_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Villages" (
    "id" SERIAL NOT NULL,
    "mapId" INTEGER NOT NULL,
    "coordinate" TEXT NOT NULL,
    "tileId" SMALLINT NOT NULL,
    "title" TEXT NOT NULL,
    "capital" BOOLEAN NOT NULL,
    "level" SMALLINT NOT NULL,
    "defense" SMALLINT NOT NULL,
    "traps" SMALLINT NOT NULL,
    "peopleRate" INTEGER NOT NULL,
    "maxPeople" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "usersConfigId" INTEGER NOT NULL,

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
    "level" SMALLINT NOT NULL,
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
CREATE TABLE "Maps" (
    "id" SERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL,
    "radius" SMALLINT NOT NULL,
    "maxRadius" SMALLINT NOT NULL,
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
    "tileId" SMALLINT NOT NULL,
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
    "price" INTEGER NOT NULL,
    "time" INTEGER NOT NULL,
    "defense" SMALLINT NOT NULL,

    CONSTRAINT "MapTileUpgradeBenefits_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Attacks" (
    "id" SERIAL NOT NULL,
    "finishedAt" TIMESTAMP(3) NOT NULL,
    "createAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "type" "AttackType" NOT NULL,
    "members" TEXT NOT NULL,
    "srcVillageId" INTEGER NOT NULL,
    "destVillageId" INTEGER,
    "srcUserConfigId" INTEGER NOT NULL,
    "desUserConfigId" INTEGER NOT NULL,
    "srcAddress" TEXT NOT NULL,
    "desAddress" TEXT NOT NULL,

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
    "report" BYTEA NOT NULL,
    "members" TEXT NOT NULL,
    "srcUserConfigId" INTEGER NOT NULL,
    "desUserConfigId" INTEGER NOT NULL,
    "createAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BattleReports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BattleNews" (
    "id" SERIAL NOT NULL,
    "mapId" INTEGER NOT NULL,
    "coordinateX" SMALLINT NOT NULL,
    "coordinateY" SMALLINT NOT NULL,
    "report" BYTEA NOT NULL,
    "createAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BattleNews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Squad" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(50) NOT NULL,
    "private" BOOLEAN NOT NULL DEFAULT true,
    "rank" INTEGER NOT NULL DEFAULT 10000,
    "memberCount" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Squad_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SquadMember" (
    "id" SERIAL NOT NULL,
    "role" "SquadRoles" NOT NULL,
    "assignGift" BOOLEAN NOT NULL DEFAULT false,
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "squadId" INTEGER NOT NULL,
    "userConfigId" INTEGER NOT NULL,

    CONSTRAINT "SquadMember_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SquadRequest" (
    "id" SERIAL NOT NULL,
    "requesterId" INTEGER NOT NULL,
    "status" "SquadRequestStatus" NOT NULL DEFAULT 'pending',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "squadId" INTEGER NOT NULL,

    CONSTRAINT "SquadRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChatMessage" (
    "id" SERIAL NOT NULL,
    "senderId" INTEGER NOT NULL,
    "profile" VARCHAR(100) NOT NULL,
    "message" VARCHAR(200) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "squadId" INTEGER NOT NULL,

    CONSTRAINT "ChatMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SquadPolicy" (
    "id" SERIAL NOT NULL,
    "req" INTEGER NOT NULL,
    "gift" INTEGER NOT NULL,
    "squadId" INTEGER NOT NULL,
    "policyRoleId" INTEGER NOT NULL,

    CONSTRAINT "SquadPolicy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SquadPolicyRole" (
    "id" SERIAL NOT NULL,
    "type" "SquadPolicyType" NOT NULL,
    "req" INTEGER NOT NULL,
    "gift" INTEGER NOT NULL,
    "factor" DOUBLE PRECISION NOT NULL,
    "max" INTEGER NOT NULL,
    "resourceTypeId" INTEGER,

    CONSTRAINT "SquadPolicyRole_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Royals" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "sex" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "royality" SMALLINT NOT NULL,
    "age" SMALLINT NOT NULL,
    "honors" SMALLINT NOT NULL,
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
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_id_idx" ON "User"("id");

-- CreateIndex
CREATE INDEX "User_email_idx" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "UserTelegram_userId_key" ON "UserTelegram"("userId");

-- CreateIndex
CREATE INDEX "UserTelegram_telId_idx" ON "UserTelegram"("telId");

-- CreateIndex
CREATE INDEX "UserTelegram_userId_idx" ON "UserTelegram"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "UserSecret_userId_key" ON "UserSecret"("userId");

-- CreateIndex
CREATE INDEX "UserSecret_userId_idx" ON "UserSecret"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "UserConfig_userId_key" ON "UserConfig"("userId");

-- CreateIndex
CREATE INDEX "UserConfig_userId_idx" ON "UserConfig"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "UserNotification_usersConfigId_key" ON "UserNotification"("usersConfigId");

-- CreateIndex
CREATE INDEX "UserNotification_usersConfigId_idx" ON "UserNotification"("usersConfigId");

-- CreateIndex
CREATE UNIQUE INDEX "Score_usersConfigId_key" ON "Score"("usersConfigId");

-- CreateIndex
CREATE INDEX "Score_rank_idx" ON "Score"("rank");

-- CreateIndex
CREATE INDEX "Score_usersConfigId_idx" ON "Score"("usersConfigId");

-- CreateIndex
CREATE UNIQUE INDEX "Friend_usersConfigId_key" ON "Friend"("usersConfigId");

-- CreateIndex
CREATE INDEX "Friend_usersConfigId_idx" ON "Friend"("usersConfigId");

-- CreateIndex
CREATE UNIQUE INDEX "Coin_usersConfigId_key" ON "Coin"("usersConfigId");

-- CreateIndex
CREATE INDEX "Coin_usersConfigId_idx" ON "Coin"("usersConfigId");

-- CreateIndex
CREATE INDEX "Resource_usersConfigId_idx" ON "Resource"("usersConfigId");

-- CreateIndex
CREATE UNIQUE INDEX "UserTasksCompleted_usersConfigId_key" ON "UserTasksCompleted"("usersConfigId");

-- CreateIndex
CREATE INDEX "Villages_usersConfigId_idx" ON "Villages"("usersConfigId");

-- CreateIndex
CREATE INDEX "People_villageId_idx" ON "People"("villageId");

-- CreateIndex
CREATE UNIQUE INDEX "PeopleQueue_peopleId_key" ON "PeopleQueue"("peopleId");

-- CreateIndex
CREATE UNIQUE INDEX "PeopleQueue_villageId_key" ON "PeopleQueue"("villageId");

-- CreateIndex
CREATE INDEX "Buildings_villageId_idx" ON "Buildings"("villageId");

-- CreateIndex
CREATE UNIQUE INDEX "BuildingUpdate_buildingId_key" ON "BuildingUpdate"("buildingId");

-- CreateIndex
CREATE INDEX "Attacks_srcUserConfigId_desUserConfigId_idx" ON "Attacks"("srcUserConfigId", "desUserConfigId");

-- CreateIndex
CREATE INDEX "AttackPeople_villageAttackId_idx" ON "AttackPeople"("villageAttackId");

-- CreateIndex
CREATE INDEX "BattleReports_createAt_srcUserConfigId_idx" ON "BattleReports"("createAt", "srcUserConfigId");

-- CreateIndex
CREATE INDEX "BattleNews_createAt_idx" ON "BattleNews"("createAt");

-- CreateIndex
CREATE INDEX "BattleNews_coordinateX_coordinateY_idx" ON "BattleNews"("coordinateX", "coordinateY");

-- CreateIndex
CREATE UNIQUE INDEX "Squad_memberCount_key" ON "Squad"("memberCount");

-- CreateIndex
CREATE UNIQUE INDEX "SquadMember_squadId_userConfigId_key" ON "SquadMember"("squadId", "userConfigId");

-- CreateIndex
CREATE INDEX "idx_squadrequest_requester" ON "SquadRequest"("requesterId");

-- CreateIndex
CREATE INDEX "idx_chatmessage_squad" ON "ChatMessage"("squadId");

-- CreateIndex
CREATE INDEX "idx_chatmessage_createdAt" ON "ChatMessage"("createdAt");

-- CreateIndex
CREATE INDEX "Royals_usersConfigId_idx" ON "Royals"("usersConfigId");

-- CreateIndex
CREATE UNIQUE INDEX "RoyalUpdates_royalId_key" ON "RoyalUpdates"("royalId");

-- AddForeignKey
ALTER TABLE "UserTelegram" ADD CONSTRAINT "UserTelegram_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserSecret" ADD CONSTRAINT "UserSecret_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserConfig" ADD CONSTRAINT "UserConfig_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserNotification" ADD CONSTRAINT "UserNotification_usersConfigId_fkey" FOREIGN KEY ("usersConfigId") REFERENCES "UserConfig"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Score" ADD CONSTRAINT "Score_usersConfigId_fkey" FOREIGN KEY ("usersConfigId") REFERENCES "UserConfig"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Friend" ADD CONSTRAINT "Friend_usersConfigId_fkey" FOREIGN KEY ("usersConfigId") REFERENCES "UserConfig"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Friend" ADD CONSTRAINT "Friend_refUsersConfigId_fkey" FOREIGN KEY ("refUsersConfigId") REFERENCES "UserConfig"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Coin" ADD CONSTRAINT "Coin_usersConfigId_fkey" FOREIGN KEY ("usersConfigId") REFERENCES "UserConfig"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Resource" ADD CONSTRAINT "Resource_resourceTypesId_fkey" FOREIGN KEY ("resourceTypesId") REFERENCES "ResourceTypes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Resource" ADD CONSTRAINT "Resource_usersConfigId_fkey" FOREIGN KEY ("usersConfigId") REFERENCES "UserConfig"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Resource" ADD CONSTRAINT "Resource_consumptionId_fkey" FOREIGN KEY ("consumptionId") REFERENCES "ResourceConsumption"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserTasks" ADD CONSTRAINT "UserTasks_tasksId_fkey" FOREIGN KEY ("tasksId") REFERENCES "Tasks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserTasks" ADD CONSTRAINT "UserTasks_usersConfigId_fkey" FOREIGN KEY ("usersConfigId") REFERENCES "UserConfig"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserTasksCompleted" ADD CONSTRAINT "UserTasksCompleted_usersConfigId_fkey" FOREIGN KEY ("usersConfigId") REFERENCES "UserConfig"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Villages" ADD CONSTRAINT "Villages_usersConfigId_fkey" FOREIGN KEY ("usersConfigId") REFERENCES "UserConfig"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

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
ALTER TABLE "MapBlocks" ADD CONSTRAINT "MapBlocks_mapId_fkey" FOREIGN KEY ("mapId") REFERENCES "Maps"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MapTileUpgradeQueue" ADD CONSTRAINT "MapTileUpgradeQueue_benefitsId_fkey" FOREIGN KEY ("benefitsId") REFERENCES "MapTileUpgradeBenefits"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Attacks" ADD CONSTRAINT "Attacks_srcVillageId_fkey" FOREIGN KEY ("srcVillageId") REFERENCES "Villages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Attacks" ADD CONSTRAINT "Attacks_destVillageId_fkey" FOREIGN KEY ("destVillageId") REFERENCES "Villages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Attacks" ADD CONSTRAINT "Attacks_srcUserConfigId_fkey" FOREIGN KEY ("srcUserConfigId") REFERENCES "UserConfig"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Attacks" ADD CONSTRAINT "Attacks_desUserConfigId_fkey" FOREIGN KEY ("desUserConfigId") REFERENCES "UserConfig"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AttackPeople" ADD CONSTRAINT "AttackPeople_peopleId_fkey" FOREIGN KEY ("peopleId") REFERENCES "People"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AttackPeople" ADD CONSTRAINT "AttackPeople_villageAttackId_fkey" FOREIGN KEY ("villageAttackId") REFERENCES "Attacks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BattleReports" ADD CONSTRAINT "BattleReports_srcUserConfigId_fkey" FOREIGN KEY ("srcUserConfigId") REFERENCES "UserConfig"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BattleReports" ADD CONSTRAINT "BattleReports_desUserConfigId_fkey" FOREIGN KEY ("desUserConfigId") REFERENCES "UserConfig"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SquadMember" ADD CONSTRAINT "SquadMember_squadId_fkey" FOREIGN KEY ("squadId") REFERENCES "Squad"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SquadMember" ADD CONSTRAINT "SquadMember_userConfigId_fkey" FOREIGN KEY ("userConfigId") REFERENCES "UserConfig"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SquadRequest" ADD CONSTRAINT "SquadRequest_squadId_fkey" FOREIGN KEY ("squadId") REFERENCES "Squad"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChatMessage" ADD CONSTRAINT "ChatMessage_squadId_fkey" FOREIGN KEY ("squadId") REFERENCES "Squad"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SquadPolicy" ADD CONSTRAINT "SquadPolicy_policyRoleId_fkey" FOREIGN KEY ("policyRoleId") REFERENCES "SquadPolicyRole"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SquadPolicy" ADD CONSTRAINT "SquadPolicy_squadId_fkey" FOREIGN KEY ("squadId") REFERENCES "Squad"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Royals" ADD CONSTRAINT "Royals_usersConfigId_fkey" FOREIGN KEY ("usersConfigId") REFERENCES "UserConfig"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoyalUpdates" ADD CONSTRAINT "RoyalUpdates_royalId_fkey" FOREIGN KEY ("royalId") REFERENCES "Royals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
