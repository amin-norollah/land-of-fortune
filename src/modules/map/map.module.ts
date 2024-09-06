import { Module } from '@nestjs/common';
import { MapController } from './map.controller';
import { CacheModule } from '../cache/cache.module';
import { MapService } from './map.service';
import { MapBlocksService } from './mapBlocks.service';
import { GeneralService } from 'src/shared/services/general.service';
import { PrismaService } from 'src/shared/services/prisma.service';
import { ConfigService } from 'src/shared/services/config.service';
import { ResourceTypesService } from '../resource/resourceTypes.service';
import { JwtService } from '@nestjs/jwt';
import { MapProtobufService } from 'src/shared/services/protobuf/mapProtobuf.service';
import { UsersConfigService } from '../users/userConfig.service';
import { CoinService } from '../resource/coin.service';
import { FriendsService } from '../friends/friends.service';
import { MapNeighborsService } from './mapNeighbors.service';
import { MapTileUpgradeQueueService } from './mapTileUpgradeQueue.service';
import { ResourceService } from '../resource/resource.service';
import { MapTileAssigneeService } from './mapTileAssignee.service';
import { MapTileUpgradeBenefitsService } from './mapTileUpgradeBenefits.service';

@Module({
  imports: [CacheModule],
  controllers: [MapController],
  providers: [
    GeneralService,
    JwtService,
    ConfigService,
    PrismaService,
    MapService,
    MapBlocksService,
    MapNeighborsService,
    ResourceService,
    ResourceTypesService,
    MapProtobufService,
    UsersConfigService,
    FriendsService,
    CoinService,
    MapTileUpgradeQueueService,
    MapTileAssigneeService,
    MapTileUpgradeBenefitsService,
  ],
})
export class MapModule {}
