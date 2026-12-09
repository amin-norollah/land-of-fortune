import { Module } from '@nestjs/common';
import { TelegramBotService } from './telegram-bot.service';
import { UsersService } from '../users/user.service';
import { PrismaService } from 'src/shared/services/prisma.service';

@Module({
  controllers: [],
  providers: [TelegramBotService, UsersService, PrismaService],
  exports: [TelegramBotService],
})
export class TelegramBotModule {}
