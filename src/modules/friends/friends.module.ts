import { Module } from '@nestjs/common';
import { FriendsController } from './friends.controller';
import { FriendsService } from './friends.service';
import { CacheModule } from '../cache/cache.module';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from 'src/shared/services/config.service';
import { GeneralService } from 'src/shared/services/general.service';
import { PrismaService } from 'src/shared/services/prisma.service';
import { ResourceService } from '../resource/resource.service';
import { ResourceTypesService } from '../resource/resourceTypes.service';
import { CoinService } from '../resource/coin.service';

@Module({
  imports: [CacheModule],
  controllers: [FriendsController],
  providers: [
    GeneralService,
    FriendsService,
    ResourceService,
    ResourceTypesService,
    PrismaService,
    ConfigService,
    JwtService,
    CoinService,
  ],
})
export class FriendsModule {}
