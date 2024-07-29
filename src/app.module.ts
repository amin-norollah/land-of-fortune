import { Module } from '@nestjs/common';
import { AuthModule } from './modules/auth/auth.module';

import { AppController } from './app.controller';
import { TelegramBotModule } from './modules/telegram-bot/telegram-bot.module';
import { UsersModule } from './modules/users/users.module';
import { MapModule } from './modules/map/map.module';
import { VillageModule } from './modules/village/village.module';
import { TasksModule } from './modules/tasks/tasks.module';
import { ResourceModule } from './modules/resource/resource.module';
import { FriendsModule } from './modules/friends/friends.module';
import { JwtStrategy } from './modules/auth/jwtStrategy';
import { ConfigService } from './shared/services/config.service';
import { CacheModule } from '@nestjs/cache-manager';

@Module({
  imports: [
    AuthModule,
    UsersModule,
    MapModule,
    VillageModule,
    TasksModule,
    ResourceModule,
    FriendsModule,
    TelegramBotModule,
    CacheModule.register({
      ttl: +process.env.DEFAULT_CACHE_TTL,
      max: 100000,
    }),
  ],
  controllers: [AppController],
  providers: [JwtStrategy, ConfigService],
})
export class AppModule {}
