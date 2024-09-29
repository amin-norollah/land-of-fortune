import { Global, Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';

@Global()
@Module({
  imports: [
    ThrottlerModule.forRoot([
      {
        name: 'short',
        ttl: 60000,
        limit: 30,
      },
      {
        name: 'medium',
        ttl: 600000,
        limit: 150,
      },
    ]),
  ],
  exports: [ThrottlerModule],
})
export class RateLimitModule {}
