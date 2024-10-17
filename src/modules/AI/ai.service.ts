import { Injectable, Logger } from '@nestjs/common';
// import { Cron, CronExpression, Interval, Timeout } from '@nestjs/schedule';
import { AiHelperService } from './aiHelper.service';
import { Cron, CronExpression } from '@nestjs/schedule';
import { timer, switchMap, retry } from 'rxjs';

@Injectable()
export class AiService {
  private readonly logger = new Logger('AiService');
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

  @Cron(CronExpression.EVERY_DAY_AT_6AM)
  handleCron() {
    const randomSecDelay = Math.floor(Math.random() * 7200); //add up to 2 hours delay

    this.logger.log(`AI Attack Service will start in ${randomSecDelay / 60} minutes`);

    //run our attack task
    //TODO: no persistence, limited scalability
    timer(randomSecDelay * 1000)
      .pipe(
        switchMap(async () => {
          this.logger.log('AI Attack Service Started');
          await this.helperService.processAttacks();
          this.logger.log('AI Attack Service Finished');
        }),
        retry(3)
      )
      .subscribe({
        error: (err) => {
          this.logger.error('Error in processing attack:', err);
        },
      });
  }
}
