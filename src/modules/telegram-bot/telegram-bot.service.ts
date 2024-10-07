import { Injectable } from '@nestjs/common';
import * as TelegramBot from 'node-telegram-bot-api';
import { CustomCacheManagerService } from '../cache/cachManager.service';
import { from } from 'rxjs';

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
    this.bot.onText(/\/start (.+)/, (msg, match) => {
      const refCode = match[1];
      const chatId = msg.chat.id;

      // if user try to open app by ref id, then set the ref id to cache
      // then when user signup successfully under 1hour, the ref will apply
      // in the create user config for new user.
      // otherwise, the ref will be removed.
      // also if user has user config, this ref id will be no longer valuable
      if (refCode && Number.parseInt(refCode)) {
        from(this.cacheManager.set(`tel-signup-${msg.chat.id.toString()}`, +refCode - 18580, 3600000)).subscribe({
          next: () => {
            console.log('User with ref code:', msg.chat, ' , ref: ', +refCode - 18580);
          },
          error: (err) => {
            console.error('Error setting cache:', err);
          },
        });
      } else {
        console.log('User: ', msg.chat);
      }

      this.sendWelcomeMessage(chatId);
    });
  }

  // private setupBotHandlers() {
  //   this.bot.onText(/\/start (.+)/, (msg, match) => {
  //     const refCode = match[1];
  //     const chatId = msg.chat.id;

  //     // if user try to open app by ref id, then set the ref id to cache
  //     // then when user signup successfully under 1hour, the ref will apply
  //     // in the create user config for new user.
  //     // otherwise, the ref will be removed.
  //     // also if user has user config, this ref id will be no longer valuable
  //     if (refCode && Number.parseInt(refCode)) {
  //       this.cacheManager.set(`tel-signup-${msg.chat.id.toString()}`, +refCode - 18580, 3600000);
  //       console.log('user with ref code:', msg.chat, ' , ref: ', +refCode - 18580);
  //     } else {
  //       console.log('user: ', msg.chat);
  //     }

  //     this.sendWelcomeMessage(chatId);
  //   });
  // }

  private async sendWelcomeMessage(chatId: number) {
    // Send an image //TODO:
    // address: https://t.me/fortune_hunters_bot/lof
    // const imageUrl = 'https://example.com/image.jpg';
    // await this.bot.sendPhoto(chatId, imageUrl);

    // Send a message
    await this.bot.sendMessage(
      chatId,
      '🌟 Welcome to Land of Fortune! 🌟\n\nLand of Fortune is a browser-based Massively Multiplayer Online Game(MMOG) where you can create and grow your own virtual empire while earning cryptocurrency powered by the TON blockchain. Connect your in-game progress to real-world rewards seamlessly.\n\nPlay easily through Telegram with engaging and addictive gameplay that will keep you hooked!\n\nJoin the Land of Fortune community and start building your empire today!\n\nhttps://t.me/fortune_hunters_bot/lof'
    );
  }
}
