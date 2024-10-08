import { Injectable } from '@nestjs/common';
import * as TelegramBot from 'node-telegram-bot-api';
import { CustomCacheManagerService } from '../cache/cachManager.service';

@Injectable()
export class TelegramBotService {
  private bot: TelegramBot;

  constructor(private readonly cacheManager: CustomCacheManagerService) {
    if (process.env.NODE_ENV !== 'development') {
      this.bot = new TelegramBot(process.env.TELEGRAM_TOKEN, { polling: true });
      this.setupBotHandlers();
    }
  }

  private setupBotHandlers() {
    this.bot.onText(/\/start/, (msg) => {
      const chatId = msg.chat.id;

      console.log('user: ', msg.chat);
      this.sendExistingUserMessage(chatId);
    });

    this.bot.on('new_chat_members', (msg) => {
      const chatId = msg.chat.id;
      const newMembers = msg.new_chat_members;

      console.log('new user: ', msg.new_chat_members, msg.chat);

      newMembers.forEach((newMember) => {
        const newMemberName = newMember.first_name || 'Commander';
        this.sendWelcomeMessage(chatId, newMemberName);
      });
    });
  }

  private async sendExistingUserMessage(chatId: number) {
    // Send a different message to existing users
    await this.bot.sendMessage(
      chatId,
      "👑 Welcome back, Commander! 👑\n\nIt's time to continue your adventure in the Land of Fortune! Strengthen your empire, strategize, and expand your territories.\n\nDon't forget: the real-world rewards are waiting for those who conquer the land!\n\nReturn to the battlefield and make your mark today:\nhttps://t.me/fortune_hunters_bot/lof"
    );
  }

  private async sendWelcomeMessage(chatId: number, newMemberName: string) {
    // address: https://t.me/fortune_hunters_bot/lof

    // Send a message
    await this.bot.sendMessage(
      chatId,
      `🌟 Welcome, ${newMemberName}, to Land of Fortune! 🌟\n\nLand of Fortune is a browser-based Massively Multiplayer Online Game(MMOG) where you can create and grow your own virtual empire while earning cryptocurrency powered by the TON blockchain. Connect your in-game progress to real-world rewards seamlessly.\n\nPlay easily through Telegram with engaging and addictive gameplay that will keep you hooked!\n\nJoin the Land of Fortune community and start building your empire today!\n\nhttps://t.me/fortune_hunters_bot/lof`
    );
  }
}
