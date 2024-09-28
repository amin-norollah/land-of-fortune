import { Module } from '@nestjs/common';
import { ResourceController } from './resource.controller';
import { ResourceService } from './resource.service';
import { ResourceTypesService } from './resourceTypes.service';
import { PrismaService } from 'src/shared/services/prisma.service';
import { ConfigService } from 'src/shared/services/config.service';
import { GeneralService } from 'src/shared/services/general.service';
import { JwtService } from '@nestjs/jwt';
import { CacheModule } from '../cache/cache.module';
import { FriendsService } from '../friends/friends.service';
import { CoinService } from './coin.service';
import { VillageService } from '../village/village.service';
import { PeopleService } from '../people/people.service';
import { PeopleTypesService } from '../people/peopleTypes.service';
import { PeopleQueueService } from '../people/peopleQueue.service';

@Module({
  imports: [CacheModule],
  controllers: [ResourceController],
  providers: [
    GeneralService,
    ResourceService,
    ResourceTypesService,
    PrismaService,
    ConfigService,
    JwtService,
    FriendsService,
    CoinService,
    VillageService,
    PeopleService,
    PeopleTypesService,
    PeopleQueueService,
  ],
})
export class ResourceModule {}
