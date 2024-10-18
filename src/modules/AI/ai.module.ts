import { Module } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { GeneralService } from 'src/shared/services/general.service';
import { PrismaService } from 'src/shared/services/prisma.service';
import { CoinService } from '../resource/coin.service';
import { AiAttackService } from './ai-attack.service';
import { ScheduleModule } from '@nestjs/schedule';
import { AttackService } from '../attack/attack.service';
import { MapService } from '../map/map.service';
import { MapBlocksService } from '../map/mapBlocks.service';
import { PeopleService } from '../people/people.service';
import { PeopleTypesService } from '../people/peopleTypes.service';
import { UsersService } from '../users/user.service';
import { UsersConfigService } from '../users/userConfig.service';
import { UsersScoreService } from '../users/userScores.service';
import { VillageService } from '../village/village.service';
import { AiHelperService } from './aiHelper.service';
import { FriendsService } from '../friends/friends.service';
import { PeopleQueueService } from '../people/peopleQueue.service';
import { ResourceTypesService } from '../resource/resourceTypes.service';
import { MapProtobufService } from 'src/shared/services/protobuf/mapProtobuf.service';
import { VillageNameService } from '../village/villageName.service';
import { AiVillageService } from './ai-village.service';

@Module({
  imports: [ScheduleModule.forRoot()],
  providers: [
    GeneralService,
    AiAttackService,
    AiVillageService,
    AiHelperService,
    PrismaService,
    ConfigService,
    JwtService,
    CoinService,
    ResourceTypesService,
    UsersService,
    UsersConfigService,
    UsersScoreService,
    FriendsService,
    MapService,
    VillageService,
    PeopleService,
    PeopleQueueService,
    PeopleTypesService,
    MapBlocksService,
    MapProtobufService,
    AttackService,
    VillageNameService,
  ],
})
export class AiModule {}
