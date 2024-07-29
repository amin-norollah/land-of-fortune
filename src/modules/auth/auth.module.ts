import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import * as dotenv from 'dotenv';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { ConfigService } from 'src/shared/services/config.service';
import { UsersService } from '../users/user.service';
import { PrismaService } from 'src/shared/services/prisma.service';
import { JwtGuard } from './jwt.guard';
dotenv.config();

@Module({
  controllers: [AuthController],
  providers: [AuthService, ConfigService, UsersService, PrismaService, JwtGuard],
  imports: [
    JwtModule.register({
      secret: process.env.JWT_CONSTANT,
      signOptions: { expiresIn: process.env.JWT_EXPIRATION_TIME },
    }),
  ],
  exports: [JwtModule],
})
export class AuthModule {}
