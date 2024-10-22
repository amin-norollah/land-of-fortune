import { Injectable, Logger } from '@nestjs/common';
import { AiHelperService } from './aiHelper.service';
import { Cron, CronExpression } from '@nestjs/schedule';

@Injectable()
export class AiVillageService {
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
   * Running every 9 days at 12:00 PM
   */
  @Cron('0 12 */9 * *')
  async handleVillageUpdate() {
    this.logger.log('AI Upgrade Village Service Started');
    await this.helperService.upgradeVillages();
    this.logger.log('AI Upgrade Village Service Finished');
  }
}
