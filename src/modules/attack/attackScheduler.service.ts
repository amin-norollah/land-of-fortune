import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { AttackService } from './attack.service';
import { PrismaService } from 'src/shared/services/prisma.service';
import { AttackWithPeople } from './models/attack.dto';
import { BattleReportService } from './battleReport.service';
import { TileReportService } from './tileReport.service';
import { VillageReportService } from './villageReport.service';
import { BattleReports } from '@prisma/client';
import { BattleReportsProtobufService } from 'src/shared/services/protobuf/battleReportsProtobuf.service';

@Injectable()
export class AttackSchedulerService {
  private readonly logger = new Logger('AiService');
  constructor(
    private prisma: PrismaService,
    private attackService: AttackService,
    private readonly battleReportService: BattleReportService,
    private readonly villageReportService: VillageReportService,
    private readonly tileReportService: TileReportService,
    private readonly protobufService: BattleReportsProtobufService
  ) {}
  // * * * * * *
  // | | | | | |
  // | | | | | day of week
  // | | | | months
  // | | | day of month
  // | | hours
  // | minutes
  // seconds (optional)

  /**
   * Manage not processed attacks
   * each 6 hours
   */
  @Cron('0 */6 * * *')
  async handleAttackProgresses() {
    this.logger.log('Attack Progress Service Started');

    let batch: AttackWithPeople[] = [];
    const batchSize = 100;

    do {
      const rawData = await this.prisma.attacks.findMany({
        where: {
          finishedAt: {
            lt: new Date(Date.now() + 5000),
          },
        },
        take: batchSize,
        include: {
          attackPeople: {
            include: {
              people: true,
            },
          },
        },
        orderBy: {
          finishedAt: 'asc',
        },
      });

      batch = rawData.map(
        (x) =>
          ({
            id: x.id,
            type: x.type,
            finishedAt: x.finishedAt,
            createAt: x.createAt,
            members: x.members,
            srcVillageId: x.srcVillageId,
            destVillageId: x.destVillageId,
            srcUserConfigId: x.srcUserConfigId,
            desUserConfigId: x.desUserConfigId,
            attackPeople: x.attackPeople,
            srcAddress: JSON.parse(x.srcAddress),
            desAddress: JSON.parse(x.desAddress),
          }) as AttackWithPeople
      );

      // Process each attack in the batch
      for (const attack of batch) {
        const report =
          attack.type === 'raiding'
            ? await this.villageReportService.reportFromAttacker(attack)
            : await this.tileReportService.report(attack);
        if (!report) {
          continue;
        }
        await this.battleReportService.create({
          report,
          members: attack.members,
          srcUserConfigId: attack.srcUserConfigId,
          desUserConfigId: attack.desUserConfigId,
        });

        //remove for src and dest
        await this.attackService.remove(attack.members, attack.id);
      }
    } while (batch.length > 0);

    //
    this.logger.log('Attack Progress Service Finished');
  }

  /**
   * Remove old reports
   * each 14 days
   */
  @Cron('0 0 */14 * *')
  async handleRemoveOldReports() {
    this.logger.log('Remove Old Battle Report Service Started');

    const daysAgo = new Date(Date.now());
    daysAgo.setDate(daysAgo.getDate() - 14);
    let batch: BattleReports[] = [];
    const batchSize = 100;

    do {
      batch = await this.prisma.battleReports.findMany({
        where: {
          createAt: {
            lt: daysAgo,
          },
        },
        take: batchSize,
      });

      // Process each attack in the batch
      for (const report of batch) {
        if (!report.claim) {
          //update claim to true
          await this.battleReportService.updateClaim(report.srcUserConfigId, report.id);

          //claim all rewards
          const battleReport = this.protobufService.deserializeData(report.report);
          if (battleReport.desVillageId) {
            //village reward
            await this.villageReportService.claimAttacker(report.srcUserConfigId, battleReport);
          } else {
            //tile reward
            await this.tileReportService.claimAttacker(report.srcUserConfigId, battleReport);
          }
        }

        //remove report
        await this.prisma.battleReports.delete({
          where: { id: report.id },
        });
      }
    } while (batch.length > 0);

    this.logger.log('Remove Old Battle Report Service Finished');
  }

  /**
   * Remove old news
   * each 7 days
   */
  @Cron('0 0 */7 * *')
  async handleRemoveOldNews() {
    this.logger.log('Remove Old News Report Service Started');

    const daysAgo = new Date(Date.now());
    daysAgo.setDate(daysAgo.getDate() - 7);

    await this.prisma.battleNews.deleteMany({
      where: {
        createAt: {
          lt: daysAgo, // Only delete reports older than this date
        },
      },
    });

    this.logger.log('Remove Old News Report Service Finished');
  }
}
