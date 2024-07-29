import { Injectable, PipeTransform, UnauthorizedException } from '@nestjs/common';
import { TelegramWebAppDataDto } from 'src/modules/users/dtos/telegramUser.dto';
import { createHmac } from 'crypto';
import { ConfigService } from 'src/shared/services/config.service';

@Injectable()
export class TelegramWebAppDataValidationPipe implements PipeTransform {
  constructor(private readonly configService: ConfigService) {}

  async transform(value: TelegramWebAppDataDto) {
    //create the data check string
    //the object is different for clicking on play button
    //or click on chat button in telegram bot
    const data_check_string = value.query_id
      ? `auth_date=${value.auth_date}\nquery_id=${value.query_id}\nuser=${JSON.stringify(value.user)}`
      : `auth_date=${value.auth_date}\nchat_instance=${value.chat_instance}\nchat_type=${value.chat_type}\nuser=${JSON.stringify(value.user)}`;

    //user has 5 mins to login successfully
    const diffTspan = new Date().getTime() - +value.auth_date * 1000;
    if (diffTspan > 300000 && this.configService.get<string>('NODE_ENV') !== 'development') {
      throw new UnauthorizedException();
    }

    //generate the secret key
    const botToken = process.env.TELEGRAM_TOKEN;
    const secret_key = createHmac('sha256', 'WebAppData').update(botToken).digest();

    //generate the HMAC-SHA256 hash and compare it with the provided hash
    const calculatedHash = createHmac('sha256', secret_key).update(data_check_string).digest('hex');

    //send back result of validation
    if (calculatedHash === value.hash) return value;
    else {
      throw new UnauthorizedException();
    }
  }
}
