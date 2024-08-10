import { BadRequestException, Body, Controller, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiBody } from '@nestjs/swagger';
import { JwtGuard } from '../auth/jwt.guard';
import { VillageService } from './village.service';
import { UserPayload, IUserPayload } from 'src/shared/decorators/user-payload.decorator';
import { VillageAttackService } from './villageAttack.service';
import { VillageAttacks, Villages } from '@prisma/client';
import { BodyVillageAttackDto, CreateVillageAttackDto, VillageAttackWithPeople } from './dtos/villageAttack.dto';
import { BattleReportService } from './battleReport.service';
import { PeopleService } from '../people/people.service';
import { VillageWithBuildingAndPeople } from './dtos/village.dto';
import { BuildingsService } from '../buildings/buildings.service';

@ApiTags('villages')
@Controller('villages')
@UseGuards(JwtGuard)
@ApiBearerAuth()
export class VillageController {
  constructor(
    private readonly vilService: VillageService,
    private readonly vilAttackService: VillageAttackService,
    private readonly battleReportService: BattleReportService,
    private readonly peopleService: PeopleService,
    private readonly buildingsService: BuildingsService
  ) {}

  /**
   *
   */
  @ApiOperation({
    summary: 'Get user villages with buildings',
  })
  @Get()
  async getVillages(@UserPayload() user: IUserPayload): Promise<VillageWithBuildingAndPeople[]> {
    const villages = await this.vilService.findAll(user);
    const villagesWithBuildings = await Promise.all(
      villages.map(async (village) => {
        const buildings = await this.buildingsService.findAll(village.id);
        const people = await this.peopleService.findAllAndUpdate(village.id, village.maxPeople);
        return {
          ...village,
          buildings: buildings,
          people: people.data,
        } as VillageWithBuildingAndPeople;
      })
    );
    return villagesWithBuildings;
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Update the village title',
  })
  @Put('/:id')
  async updateUserConfig(
    @UserPayload() user: IUserPayload,
    @Param('id') viId: number,
    @Body() body: { name: string }
  ): Promise<Villages> {
    if (body.name.length > 20) {
      throw new BadRequestException('Name must be limited to a maximum of 20 characters');
    }
    return this.vilService.update(user, +viId, { title: body.name });
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Create new village attack',
  })
  @ApiBody({
    type: BodyVillageAttackDto,
  })
  @Post('/attack')
  async createNewAttack(
    @UserPayload() user: IUserPayload,
    @Body() body: BodyVillageAttackDto
  ): Promise<VillageAttacks> {
    //check if num people to attack available
    const allPeople = await this.peopleService.findAll(+body.srcVillageId);
    for (const agent of body.agents) {
      const peo = allPeople.data.find((x) => x.id === agent.peopleId);
      if (peo.amount - peo.block < agent.num) {
        throw new BadRequestException(`Not available soldiers. pId:${peo.id} `);
      }
    }

    //block people
    await this.peopleService.blockPeople(
      body.srcVillageId,
      body.agents.map((x) => {
        return {
          num: x.num,
          peopleId: x.peopleId,
        };
      })
    );

    //TODO: map service should calculate "time"

    //create village attack
    const attack: CreateVillageAttackDto = {
      time: new Date(),
      report: '',
      claim: false,
      srcVillageId: body.srcVillageId,
      destVillageId: body.destVillageId,
    };

    return this.vilAttackService.create(user, attack, body.agents);
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Get village attacks',
  })
  @Get('/:vilId/attack')
  async getVillageAttacks(
    @UserPayload() user: IUserPayload,
    @Param('vilId') viId: number
  ): Promise<{
    src: VillageAttackWithPeople[];
    dest: VillageAttacks[];
  }> {
    //check if user wants to get valid data
    const village = await this.vilService.findOne(user, +viId);

    if (!village) {
      throw new BadRequestException('Do not attempt to cheat!');
    }

    //get src and dest attacks
    const src: VillageAttackWithPeople[] = await this.vilAttackService.findSrcAttacks(user, +viId);
    const dest: VillageAttacks[] = await this.vilAttackService.findDesAttacks(user, +viId);

    //update previous attacks
    const now = new Date();
    for (const s of src) {
      if (s.time <= now && s.report === '') {
        const { result, report } = await this.battleReportService.reportFromAttacker(user, s);
        s.report = report;
        await this.vilAttackService.update(s.id, {
          report: s.report,
          claim: result === 'lose',
        });
      }
    }

    for (const d of dest) {
      if (d.time <= now && d.report === '') {
        const attack: VillageAttackWithPeople = await this.vilAttackService.findOne(+d.id);
        const { result, report } = await this.battleReportService.reportFromDefender(user, attack);
        d.report = report;
        await this.vilAttackService.update(d.id, {
          report: d.report,
          claim: result === 'lose',
        });
      }
    }

    return { src, dest };
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Claim village attack',
  })
  @Put('/:vilId/attack/:attackId')
  async claimVillageAttack(
    @UserPayload() user: IUserPayload,
    @Param('vilId') vilId: number,
    @Param('attackId') attackId: number
  ): Promise<void> {
    const villageAttack: VillageAttackWithPeople = await this.vilAttackService.findOne(+attackId);

    //guard
    if (villageAttack.claim || villageAttack.report === '') {
      throw new BadRequestException('The request is not valid');
    }

    //claim all rewards
    await this.battleReportService.claimAttacker(user, +vilId, villageAttack);

    //update claim to true
    this.vilAttackService.update(villageAttack.id, { claim: true });
  }
}
