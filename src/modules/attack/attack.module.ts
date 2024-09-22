import { Module } from '@nestjs/common';
import { AttackController } from './attack.controller';
import { AttackService } from './attack.service';
import { CacheModule } from '../cache/cache.module';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from 'src/shared/services/config.service';
import { PrismaService } from 'src/shared/services/prisma.service';
import { TileReportService } from './tileReport.service';
import { VillageReportService } from './villageReport.service';
import { GeneralService } from 'src/shared/services/general.service';
import { MapBlocksService } from '../map/mapBlocks.service';
import { MapNeighborsService } from '../map/mapNeighbors.service';
import { MapTileAssigneeService } from '../map/mapTileAssignee.service';
import { MapTileUpgradeBenefitsService } from '../map/mapTileUpgradeBenefits.service';
import { PeopleService } from '../people/people.service';
import { PeopleTypesService } from '../people/peopleTypes.service';
import { CoinService } from '../resource/coin.service';
import { ResourceService } from '../resource/resource.service';
import { UsersConfigService } from '../users/userConfig.service';
import { UsersScoreService } from '../users/userScores.service';
import { VillageService } from '../village/village.service';
import { BattleReportService } from './battleReport.service';
import { FriendsService } from '../friends/friends.service';
import { ResourceTypesService } from '../resource/resourceTypes.service';
import { PeopleQueueService } from '../people/peopleQueue.service';
import { MapProtobufService } from 'src/shared/services/protobuf/mapProtobuf.service';
import { BattleReportsProtobufService } from 'src/shared/services/protobuf/battleReportsProtobuf.service';
import { BattleNewsService } from './battleNews.service';
import { BattleNewsProtobufService } from 'src/shared/services/protobuf/battleNewsProtobuf.service';

@Module({
  imports: [CacheModule],
  controllers: [AttackController],
  providers: [
    JwtService,
    ConfigService,
    GeneralService,
    PrismaService,
    AttackService,
    VillageReportService,
    TileReportService,
    BattleReportService,
    BattleReportsProtobufService,
    UsersConfigService,
    UsersScoreService,
    CoinService,
    ResourceService,
    PeopleService,
    PeopleTypesService,
    MapBlocksService,
    MapTileAssigneeService,
    MapProtobufService,
    MapTileUpgradeBenefitsService,
    MapNeighborsService,
    VillageService,
    UsersScoreService,
    FriendsService,
    ResourceTypesService,
    PeopleQueueService,
    BattleNewsService,
    BattleNewsProtobufService,
  ],
})
export class AttackModule {}
