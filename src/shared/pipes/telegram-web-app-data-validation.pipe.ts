import { Injectable, PipeTransform, UnauthorizedException } from '@nestjs/common';
import { TelegramWebAppDataDto } from 'src/modules/users/dtos/telegramUser.dto';
import { createHmac } from 'crypto';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class TelegramWebAppDataValidationPipe implements PipeTransform {
  constructor(private readonly configService: ConfigService) {}

  async transform(value: TelegramWebAppDataDto) {
    //create the data check string
    //the object is different for clicking on play button
    //or click on chat button in telegram bot
    const data_check_string = this.generateDataCheckString(value);

    // value.query_id
    //   ? `auth_date=${value.auth_date}\nquery_id=${value.query_id}\nstart_param=${value.start_param}\nuser=${JSON.stringify(value.user)}`
    //   : `auth_date=${value.auth_date}\nchat_instance=${value.chat_instance}\nchat_type=${value.chat_type}\nstart_param=${value.start_param}\nuser=${JSON.stringify(value.user)}`;

    //user has 5 mins to login successfully
    const diffTspan = new Date(Date.now()).getTime() - +value.auth_date * 1000;
    if (diffTspan > 300000 && this.configService.get<string>('NODE_ENV') === 'production') {
      throw new UnauthorizedException();
    }

    //generate the secret key
    const botToken = process.env.TELEGRAM_TOKEN;
    if (!botToken) {
      throw new Error('Bot token is not fetch!');
    }

    const secret_key = createHmac('sha256', 'WebAppData').update(botToken).digest();

    //generate the HMAC-SHA256 hash and compare it with the provided hash
    const calculatedHash = createHmac('sha256', secret_key).update(data_check_string).digest('hex');

    //send back result of validation
    // console.log(calculatedHash);
    if (calculatedHash === value.hash) return value;
    else {
      throw new UnauthorizedException();
    }
  }

  private generateDataCheckString(value: TelegramWebAppDataDto): string {
    const userSorted = JSON.stringify(value.user);

    const fields = value.query_id
      ? {
          auth_date: value.auth_date,
          query_id: value.query_id,
          start_param: value.start_param,
          user: userSorted,
        }
      : {
          auth_date: value.auth_date,
          chat_instance: value.chat_instance,
          chat_type: value.chat_type,
          start_param: value.start_param,
          user: userSorted,
        };

    const sortedFields = Object.keys(fields)
      .sort()
      .filter((key) => fields[key] !== undefined)
      .map((key) => `${key}=${fields[key]}`)
      .join('\n');

    return sortedFields;
  }
}
