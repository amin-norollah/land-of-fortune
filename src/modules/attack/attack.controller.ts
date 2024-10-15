import { BadRequestException, Body, Controller, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import { AttackService } from './attack.service';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiBody } from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import { UserPayload, IUserPayload } from 'src/shared/decorators/user-payload.decorator';
import { JwtGuard } from '../auth/jwt.guard';
import { BattleReportService } from './battleReport.service';
import { AttackWithPeople, BodyAttackDto, CreateAttackDto } from './models/attack.dto';
import { Attacks, BattleReports } from '@prisma/client';
import { PeopleService } from '../people/people.service';
import { VillageReportService } from './villageReport.service';
import { TileReportService } from './tileReport.service';
import { UsersConfigService } from '../users/userConfig.service';
import { BattleReportsProtobufService } from 'src/shared/services/protobuf/battleReportsProtobuf.service';
import { VillageService } from '../village/village.service';
import { BattleNewsService } from './battleNews.service';
import { IsIntPipe } from 'src/shared/pipes/isIntPipe.pipe';

@ApiTags('attacks')
@Controller('attacks')
@UseGuards(ThrottlerGuard)
@UseGuards(JwtGuard)
@ApiBearerAuth()
export class AttackController {
  constructor(
    private readonly userConfigService: UsersConfigService,
    private readonly peopleService: PeopleService,
    private readonly attackService: AttackService,
    private readonly battleReportService: BattleReportService,
    private readonly villageService: VillageService,
    private readonly villageReportService: VillageReportService,
    private readonly tileReportService: TileReportService,
    private readonly battleNewsService: BattleNewsService,
    private readonly protobufService: BattleReportsProtobufService
  ) {}

  /**
   *
   */
  @ApiOperation({
    summary: 'Create new attack',
  })
  @ApiBody({
    type: BodyAttackDto,
  })
  @Post()
  async createNewAttack(
    @UserPayload() user: IUserPayload,
    @Body() body: BodyAttackDto
  ): Promise<AttackWithPeople | null> {
    //check if num people to attack available
    const allPeople = await this.peopleService.findAll(+body.src.villageId);
    for (const agent of body.agents) {
      const peo = allPeople.data.find((x) => x.id === agent.peopleId);

      if (!peo || peo.amount - peo.block < agent.num) {
        throw new BadRequestException(`Not available units. pId:${peo?.id} `);
      }
    }

    //block people
    await this.peopleService.blockPeople(
      body.src.villageId,
      body.agents.map((x) => {
        return {
          num: x.num,
          peopleId: x.peopleId,
        };
      })
    );

    //calculate finish time
    const timeSpan = this.attackService.calcAttackTimeSpan(body.src.address, body.des.address);
    const finishAt = new Date(Date.now() + timeSpan * 1000); //new Date(Date.now() + 25000); //

    //get src and dest user configs, and check if exist
    const srcUserConfig = await this.userConfigService.findByUserConfigId(body.src.userConfigId);
    const desUserConfig = await this.userConfigService.findByUserConfigId(body.des.userConfigId);
    if (!srcUserConfig || !desUserConfig) {
      throw new BadRequestException('Src or/and des users are not found!');
    }

    //create attack
    const attack: CreateAttackDto = {
      finishedAt: finishAt,
      type: body.type,
      members: `${srcUserConfig.name},${desUserConfig.name}`,
      srcVillageId: body.src.villageId,
      destVillageId: body.des.villageId,
      srcUserConfigId: srcUserConfig.id,
      desUserConfigId: desUserConfig.id,
      srcAddress: body.src.address,
      desAddress: body.des.address,
    };

    //create attack
    const createdAttack = await this.attackService.create(user, attack, body.agents);

    //send notification about attack to defender
    await this.userConfigService.manageNotification(desUserConfig.usersId, desUserConfig.id, 'add');

    //get attack from db
    return this.attackService.findOne(createdAttack.id);
  }

  /**
   *
   *
   *
   */
  @ApiOperation({
    summary: 'Get and manage attacks',
  })
  @Get()
  async getAttacks(@UserPayload() user: IUserPayload): Promise<AttackWithPeople[]> {
    //get src and dest attacks
    let src: AttackWithPeople[] = await this.attackService.findSrcAttacks(user);
    let dest: Attacks[] = await this.attackService.findDesAttacks(user);

    //update previous attacks
    const nowUtc = Date.now() + 5000; //add 5 seconds to handle attack that are almost
    let removedIds: number[] = [];
    for (const s of src) {
      if (new Date(s.finishedAt).getTime() <= nowUtc) {
        const report =
          s.type === 'raiding'
            ? await this.villageReportService.reportFromAttacker(s)
            : await this.tileReportService.report(s);
        if (!report) {
          throw new BadRequestException('Battle report is not acceptable!');
        }
        await this.battleReportService.create({
          report,
          members: s.members,
          srcUserConfigId: s.srcUserConfigId,
          desUserConfigId: s.desUserConfigId,
        });
        await this.attackService.remove(user, s.id);
        removedIds.push(s.id);
      }
    }

    //removed src based of id
    src = src.filter((x) => !removedIds.includes(x.id));
    removedIds = [];

    //destination attacks
    for (const d of dest) {
      if (new Date(d.finishedAt).getTime() <= nowUtc) {
        const attack: AttackWithPeople | null = await this.attackService.findOne(+d.id);
        if (!attack) {
          removedIds.push(d.id);
          continue;
        }
        const report =
          d.type === 'raiding'
            ? await this.villageReportService.reportFromDefender(attack)
            : await this.tileReportService.report(attack);
        if (!report) {
          throw new BadRequestException('Battle report is not acceptable!');
        }
        await this.battleReportService.create({
          report,
          members: d.members,
          srcUserConfigId: d.srcUserConfigId,
          desUserConfigId: d.desUserConfigId,
        });
        await this.attackService.remove(user, d.id);
        removedIds.push(d.id);
      }
    }
    //removed des based of id
    dest = dest.filter((x) => !removedIds.includes(x.id));

    return [
      ...src,
      ...dest.map((x) => {
        return { ...x, srcAddress: JSON.parse(x.srcAddress), desAddress: JSON.parse(x.desAddress) } as AttackWithPeople;
      }),
    ];
  }

  /**
   *
   *
   *
   */
  @ApiOperation({
    summary: 'Get battle reports',
  })
  @Get('history')
  async getReports(@UserPayload() user: IUserPayload) {
    const all = await this.battleReportService.findAll(user.configId);

    return all.map((x) => ({
      ...x,
      mode: x.srcUserConfigId === user.configId ? 'src' : 'des',
      report: Object.values(new Uint8Array(x.report)),
    }));
  }

  /**
   *
   *
   *
   */
  @ApiOperation({
    summary: 'Claim battle report reward',
  })
  @Put('claim/:reportId')
  async claimVillageAttack(
    @UserPayload() user: IUserPayload,
    @Param('reportId', new IsIntPipe()) reportId: number
  ): Promise<void> {
    const report: BattleReports | null = await this.battleReportService.findOne(user.configId, +reportId);

    //guard
    if (!report || report.claim) {
      throw new BadRequestException('The request is not valid');
    }

    //update claim to true
    await this.battleReportService.updateClaim(user.configId, +reportId);

    //claim all rewards
    const battleReport = this.protobufService.deserializeData(report.report);
    if (battleReport.desVillageId) {
      //village reward
      await this.villageReportService.claimAttacker(user.configId, battleReport);
    } else {
      //tile reward
      await this.tileReportService.claimAttacker(user.configId, battleReport);

      //level progress in userConfig
      await this.userConfigService.levelProgress(user, 2);
    }
  }

  /**
   *
   *
   *
   */
  @ApiOperation({
    summary: 'Get battle news for this user',
  })
  @Get('news')
  async getNews(@UserPayload() user: IUserPayload): Promise<{ time: Date; coordinate: string; report: number[] }[]> {
    const capital = await this.villageService.findCapital(user.configId);
    if (!capital) {
      throw new BadRequestException('User has to capital village!');
    }
    return (await this.battleNewsService.find(capital.mapId, capital.coordinate)).map((x) => {
      return {
        time: x.createAt,
        coordinate: `${x.coordinateX},${x.coordinateY}`,
        report: Object.values(new Uint8Array(x.report)),
      };
    });
  }
}
