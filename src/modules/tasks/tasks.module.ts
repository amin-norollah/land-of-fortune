import { Module } from '@nestjs/common';
import { TasksController } from './tasks.controller';
import { TasksService } from './tasks.service';
import { JwtService } from '@nestjs/jwt';
import { GeneralService } from 'src/shared/services/general.service';
import { PrismaService } from 'src/shared/services/prisma.service';
import { UserTasksService } from './userTasks.service';
import { CacheModule } from '../cache/cache.module';
import { ConfigService } from 'src/shared/services/config.service';
import { CoinService } from '../resource/coin.service';
import { FriendsService } from '../friends/friends.service';
import { ResourceService } from '../resource/resource.service';
import { ResourceTypesService } from '../resource/resourceTypes.service';

@Module({
  imports: [CacheModule],
  controllers: [TasksController],
  providers: [
    JwtService,
    GeneralService,
    ConfigService,
    CoinService,
    PrismaService,
    TasksService,
    UserTasksService,
    FriendsService,
    ResourceService,
    ResourceTypesService,
  ],
})
export class TasksModule {}
