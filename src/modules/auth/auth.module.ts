import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { ConfigService } from 'src/shared/services/config.service';
import { UsersService } from '../users/user.service';
import { PrismaService } from 'src/shared/services/prisma.service';
import { JwtGuard } from './jwt.guard';
import { CacheModule } from '../cache/cache.module';
import { UsersConfigService } from '../users/userConfig.service';

@Module({
  imports: [
    JwtModule.register({
      secret: process.env.JWT_CONSTANT,
      signOptions: { expiresIn: process.env.JWT_EXPIRATION_TIME },
    }),
    CacheModule,
  ],
  exports: [JwtModule],
  controllers: [AuthController],
  providers: [AuthService, ConfigService, UsersService, UsersConfigService, PrismaService, JwtGuard],
})
export class AuthModule {}
