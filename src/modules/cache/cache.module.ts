import { Module } from '@nestjs/common';
import { CacheModule as NestCacheModule } from '@nestjs/cache-manager';

@Module({
  imports: [
    NestCacheModule.register({
      ttl: +process.env.DEFAULT_CACHE_TTL,
      max: 100000,
    }),
  ],
  exports: [NestCacheModule],
})
export class CacheModule {}
