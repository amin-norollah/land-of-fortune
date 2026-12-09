import { Injectable, Logger } from '@nestjs/common';
// import { Cron, CronExpression, Interval, Timeout } from '@nestjs/schedule';
import { AiHelperService } from './aiHelper.service';
import { Cron, CronExpression } from '@nestjs/schedule';
import { timer, switchMap, retry } from 'rxjs';

@Injectable()
export class AiAttackService {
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

  /**
   *
   */
  @Cron(CronExpression.EVERY_DAY_AT_6AM)
  handleAttack_6AM() {
    // only attack if there is a chance
    const proceedAttack = Math.random() > 0.5;
    if (!proceedAttack) return;

    const randomSecDelay = Math.floor(Math.random() * 7200); //add up to 2 hours delay
    this.logger.log(`AI Attack Service will start in ${Math.floor(randomSecDelay / 60)} minutes`);

    //run our attack task
    this.attackTask(randomSecDelay);
  }

  /**
   *
   */
  @Cron(CronExpression.EVERY_DAY_AT_3PM)
  handleAttack_3PM() {
    // only attack if there is a chance
    const proceedAttack = Math.random() > 0.5;
    if (!proceedAttack) return;

    const randomSecDelay = Math.floor(Math.random() * 7200); //add up to 2 hours delay
    this.logger.log(`AI Attack Service will start in ${Math.floor(randomSecDelay / 60)} minutes`);

    //run our attack task
    this.attackTask(randomSecDelay);
  }

  /**
   * TODO: no persistence, limited scalability
   */
  private attackTask(randomSecDelay: number) {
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
