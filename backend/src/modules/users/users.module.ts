import { Module } from '@nestjs/common';
import { UserController } from './user.controller';
import { UsersService } from './user.service';
import { PrismaService } from 'src/shared/services/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UsersConfigService } from './userConfig.service';
import { UsersScoreService } from './userScores.service';
import { GeneralService } from 'src/shared/services/general.service';
import { ColorService } from 'src/shared/services/color.service';
import { FriendsService } from '../friends/friends.service';
import { CoinService } from '../resource/coin.service';

@Module({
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
    FriendsService,
    CoinService,
  ],
})
export class UsersModule {}
