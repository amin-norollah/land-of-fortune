import { Module } from '@nestjs/common';
import { UserController } from './user.controller';
import { UsersService } from './user.service';
import { PrismaService } from 'src/shared/services/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from 'src/shared/services/config.service';
import { UsersConfigService } from './userConfig.service';
import { UsersScoreService } from './userScores.service';
import { CacheModule } from '../cache/cache.module';
import { GeneralService } from 'src/shared/services/general.service';
import { ColorService } from 'src/shared/services/color.service';

@Module({
  imports: [CacheModule],
  controllers: [UserController],
  providers: [
    GeneralService,
    ColorService,
    UsersService,
    UsersConfigService,
    UsersScoreService,
    PrismaService,
    JwtService,
    ConfigService,
  ],
})
export class UsersModule {}
