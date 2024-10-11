import { Global, Module } from '@nestjs/common';
import { CacheStore as NestCacheStore, CacheModule as NestCacheModule } from '@nestjs/cache-manager';
import { redisStore } from 'cache-manager-redis-store';
import { ConfigService } from '@nestjs/config';
import { CustomCacheManagerService } from './cachManager.service';

@Global()
@Module({
  imports: [
    NestCacheModule.registerAsync({
      isGlobal: true,
      useFactory: async (config: ConfigService) => {
        const store = await redisStore({
          socket: {
            host: config.get<string>('REDIS_HOST'),
            port: config.get<number>('REDIS_PORT'),
          },
          password: config.get<string>('REDIS_PASSWORD'),
          ttl: +(config.get<string>('DEFAULT_CACHE_TTL') ?? 120000),
        });

        return {
          store: store as unknown as NestCacheStore,
        };
      },
      inject: [ConfigService],
    }),
  ],
  providers: [CustomCacheManagerService],
  exports: [NestCacheModule, CustomCacheManagerService],
})
export class CacheModule {}
