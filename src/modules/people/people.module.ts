import { Module } from '@nestjs/common';
import { PeopleController } from './people.controller';
import { PeopleService } from './people.service';

import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from 'src/shared/services/prisma.service';
import { PeopleTypesService } from './peopleTypes.service';
import { GeneralService } from 'src/shared/services/general.service';
import { PeopleReqsService } from './peopleReqs.service';
import { ResourceService } from '../resource/resource.service';
import { ResourceTypesService } from '../resource/resourceTypes.service';
import { FriendsService } from '../friends/friends.service';
import { PeopleQueueService } from './peopleQueue.service';
import { BuildingsService } from '../buildings/buildings.service';
import { BuildingTypesService } from '../buildings/buildingTypes.service';
import { CoinService } from '../resource/coin.service';
import { UsersConfigService } from '../users/userConfig.service';
import { UsersService } from '../users/user.service';
import { VillageService } from '../village/village.service';

@Module({
  controllers: [PeopleController],
  providers: [
    UsersService,
    VillageService,
    PeopleService,
    PeopleTypesService,
    PeopleQueueService,
    PrismaService,
    ConfigService,
    JwtService,
    GeneralService,
    PeopleReqsService,
    ResourceService,
    ResourceTypesService,
    FriendsService,
    BuildingsService,
    BuildingTypesService,
    CoinService,
    UsersConfigService,
  ],
})
export class PeopleModule {}
