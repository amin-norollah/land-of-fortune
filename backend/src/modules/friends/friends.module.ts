import { Module } from '@nestjs/common';
import { FriendsController } from './friends.controller';
import { FriendsService } from './friends.service';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { GeneralService } from 'src/shared/services/general.service';
import { PrismaService } from 'src/shared/services/prisma.service';
import { CoinService } from '../resource/coin.service';

@Module({
  controllers: [FriendsController],
  providers: [PrismaService, GeneralService, FriendsService, ConfigService, JwtService, CoinService],
})
export class FriendsModule {}
