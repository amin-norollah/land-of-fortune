import { Injectable } from '@nestjs/common';
import * as TelegramBot from 'node-telegram-bot-api';

@Injectable()
export class TelegramBotService {
  private bot: TelegramBot;

  constructor() {
    if (process.env.NODE_ENV !== 'development') {
      this.bot = new TelegramBot(process.env.TELEGRAM_TOKEN, { polling: true });
      this.setupBotHandlers();
    }
  }

  private setupBotHandlers() {
    this.bot.onText(/\/start (.+)/, (msg, match) => {
      const refCode = match[1];
      const chatId = msg.chat.id;

      console.log('msg.chat', msg.chat, ' , ref: ', refCode);

      //TODO: if not exist, create new user and add referral code for ref
      // const refUserConfigId = +refCode -18580;

      // msg.chat {
      //   id: 33175229,
      //   first_name: 'Faeze',
      //   username: 'faezeap77',
      //   type: 'private'
      // }
      // msg.chat {
      //   id: 5614989432,
      //   first_name: 'Amin',
      //   username: 'Balrug',
      //   type: 'private'
      // }

      // this.saveRefCodeToBackend(refCode, chatId);
      this.sendWelcomeMessage(chatId);
    });
  }

  private async sendWelcomeMessage(chatId: number) {
    // Send an image //TODO:
    // address: https://t.me/fortune_hunters_bot/lof
    // const imageUrl = 'https://example.com/image.jpg';
    // await this.bot.sendPhoto(chatId, imageUrl);

    // Send a message
    await this.bot.sendMessage(
      chatId,
      '🌟Welcome to @fortune_hunters_bot!🌟 \n\nLand of Fortune is a browser-based MMOG where you can build and manage your own virtual empire, earning a custom TON blockchain-based cryptocurrency. Seamlessly integrate your in-game activities with real-world financial incentives.\n\nEasy to play on Telegram, yet deep and addictive gameplay will keep you coming back.\n\nJoin the Land of Fortune community today and start building your virtual empire!\n\nhttps://t.me/fortune_hunters_bot/lof'
    );
  }
}
