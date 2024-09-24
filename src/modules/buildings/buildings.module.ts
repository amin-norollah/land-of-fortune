import { Module } from '@nestjs/common';
import { BuildingsService } from './buildings.service';
import { BuildingsController } from './buildings.controller';
import { ConfigService } from 'src/shared/services/config.service';
import { GeneralService } from 'src/shared/services/general.service';
import { PeopleService } from '../people/people.service';
import { ResourceService } from '../resource/resource.service';
import { VillageService } from '../village/village.service';
import { BuildingGiftsService } from './buildingGifts.service';
import { BuildingReqsService } from './buildingReqs.service';
import { BuildingTypesService } from './buildingTypes.service';
import { PrismaService } from 'src/shared/services/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { CacheModule } from '../cache/cache.module';
import { ResourceTypesService } from '../resource/resourceTypes.service';
import { FriendsService } from '../friends/friends.service';
import { PeopleTypesService } from '../people/peopleTypes.service';
import { PeopleReqsService } from '../people/peopleReqs.service';
import { PeopleQueueService } from '../people/peopleQueue.service';
import { CoinService } from '../resource/coin.service';
import { UsersConfigService } from '../users/userConfig.service';

@Module({
  imports: [CacheModule],
  controllers: [BuildingsController],
  providers: [
    GeneralService,
    PrismaService,
    UsersConfigService,
    PeopleTypesService,
    ResourceTypesService,
    BuildingsService,
    BuildingReqsService,
    BuildingTypesService,
    BuildingGiftsService,
    ConfigService,
    VillageService,
    ResourceService,
    JwtService,
    PeopleService,
    FriendsService,
    PeopleReqsService,
    PeopleQueueService,
    CoinService,
  ],
})
export class BuildingsModule {}
