import { Global, Module } from '@nestjs/common';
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
import { CacheModule } from './modules/cache/cache.module';
import { ConfigurationModule } from './modules/configuration/configuration.module';
import { BuildingsModule } from './modules/buildings/buildings.module';
import { PeopleModule } from './modules/people/people.module';
import { RateLimitModule } from './modules/rate-limit/rate-limit.module';
import { AttackModule } from './modules/attack/attack.module';
import { AiModule } from './modules/AI/ai.module';
import { ConfigModule, ConfigService } from '@nestjs/config';

@Global()
@Module({
  imports: [
    AuthModule,
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
      // envFilePath: '.development.env',
    }),
    CacheModule,
    UsersModule,
    AiModule,
    MapModule,
    AttackModule,
    VillageModule,
    TasksModule,
    ResourceModule,
    FriendsModule,
    TelegramBotModule,
    BuildingsModule,
    ConfigurationModule,
    PeopleModule,
    RateLimitModule,
  ],
  controllers: [AppController],
  providers: [JwtStrategy, ConfigService],
})
export class AppModule {}
