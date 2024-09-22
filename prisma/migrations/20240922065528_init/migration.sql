-- AlterTable
ALTER TABLE "BattleReports" ADD COLUMN     "createAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateIndex
CREATE INDEX "AttackPeople_villageAttackId_idx" ON "AttackPeople"("villageAttackId");

-- CreateIndex
CREATE INDEX "Attacks_srcUserConfigId_desUserConfigId_idx" ON "Attacks"("srcUserConfigId", "desUserConfigId");

-- CreateIndex
CREATE INDEX "BattleNews_createAt_coordinate_idx" ON "BattleNews"("createAt", "coordinate");

-- CreateIndex
CREATE INDEX "BattleReports_createAt_srcUserConfigId_idx" ON "BattleReports"("createAt", "srcUserConfigId");

-- CreateIndex
CREATE INDEX "Buildings_villageId_idx" ON "Buildings"("villageId");

-- CreateIndex
CREATE INDEX "Coin_usersConfigId_idx" ON "Coin"("usersConfigId");

-- CreateIndex
CREATE INDEX "Friends_usersConfigId_idx" ON "Friends"("usersConfigId");

-- CreateIndex
CREATE INDEX "People_villageId_idx" ON "People"("villageId");

-- CreateIndex
CREATE INDEX "Resource_usersConfigId_idx" ON "Resource"("usersConfigId");

-- CreateIndex
CREATE INDEX "Royals_usersConfigId_idx" ON "Royals"("usersConfigId");

-- CreateIndex
CREATE INDEX "Scores_usersConfigId_idx" ON "Scores"("usersConfigId");

-- CreateIndex
CREATE INDEX "Users_telegramId_idx" ON "Users"("telegramId");

-- CreateIndex
CREATE INDEX "UsersConfig_usersId_idx" ON "UsersConfig"("usersId");

-- CreateIndex
CREATE INDEX "Villages_usersConfigId_idx" ON "Villages"("usersConfigId");
