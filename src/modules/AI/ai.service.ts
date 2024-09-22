import { Injectable } from '@nestjs/common';
// import { Cron, CronExpression, Interval, Timeout } from '@nestjs/schedule';
import { AiHelperService } from './aiHelper.service';

@Injectable()
export class AiService {
  constructor(private helperService: AiHelperService) {}
  // * * * * * *
  // | | | | | |
  // | | | | | day of week
  // | | | | months
  // | | | day of month
  // | | hours
  // | minutes
  // seconds (optional)
  // @Cron('45 * * * * *') // Runs every minute at 45 seconds
  // @Cron(CronExpression.EVERY_30_SECONDS)
  // handleCron() {
  //   console.log('Cron job executed at 45 seconds past the minute');
  // }

  // @Interval(10000) // Runs every 10 seconds
  // handleInterval() {
  //   console.log('Interval task executed every 10 seconds');
  // }

  // @Timeout(5000) // Runs once after 5 seconds
  // handleTimeout() {
  //   console.log('Timeout task executed after 5 seconds');
  // }
}
