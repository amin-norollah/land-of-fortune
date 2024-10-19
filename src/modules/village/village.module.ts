import { Module } from '@nestjs/common';
import { VillageService } from './village.service';
import { VillageController } from './village.controller';

import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from 'src/shared/services/prisma.service';
import { BattleReportService } from '../attack/battleReport.service';
import { UsersService } from '../users/user.service';
import { UsersScoreService } from '../users/userScores.service';
import { ResourceService } from '../resource/resource.service';
import { PeopleService } from '../people/people.service';
import { PeopleTypesService } from '../people/peopleTypes.service';
import { GeneralService } from 'src/shared/services/general.service';
import { ResourceTypesService } from '../resource/resourceTypes.service';
import { FriendsService } from '../friends/friends.service';
import { BuildingsService } from '../buildings/buildings.service';
import { PeopleReqsService } from '../people/peopleReqs.service';
import { PeopleQueueService } from '../people/peopleQueue.service';
import { CoinService } from '../resource/coin.service';
import { UsersConfigService } from '../users/userConfig.service';
import { BuildingTypesService } from '../buildings/buildingTypes.service';
import { MapService } from '../map/map.service';
import { MapBlocksService } from '../map/mapBlocks.service';
import { MapProtobufService } from 'src/shared/services/protobuf/mapProtobuf.service';
import { VillageNameService } from './villageName.service';
import { BattleReportsProtobufService } from 'src/shared/services/protobuf/battleReportsProtobuf.service';
import { AiHelperService } from '../AI/aiHelper.service';
import { AttackService } from '../attack/attack.service';
import { ColorService } from 'src/shared/services/color.service';
import { BuildingsController } from '../buildings/buildings.controller';
import { BuildingReqsService } from '../buildings/buildingReqs.service';
import { BuildingGiftsService } from '../buildings/buildingGifts.service';

@Module({
  controllers: [VillageController],
  providers: [
    GeneralService,
    ColorService,
    BattleReportService,
    VillageService,
    VillageNameService,
    BuildingsService,
    BuildingsController,
    BuildingReqsService,
    BuildingGiftsService,
    PrismaService,
    JwtService,
    ConfigService,
    UsersService,
    UsersScoreService,
    UsersConfigService,
    BuildingTypesService,
    MapService,
    MapBlocksService,
    MapProtobufService,
    ResourceService,
    ResourceTypesService,
    PeopleService,
    PeopleTypesService,
    FriendsService,
    PeopleReqsService,
    PeopleQueueService,
    CoinService,
    BattleReportsProtobufService,
    AiHelperService,
    AttackService,
  ],
})
export class VillageModule {}
