import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiBody } from '@nestjs/swagger';
import { JwtGuard } from '../auth/jwt.guard';
import { VillageService } from './village.service';
import { UserPayload, IUserPayload } from 'src/shared/decorators/user-payload.decorator';
import { VillageAttackService } from './villageAttack.service';
import { Maps, UsersConfig, VillageAttacks, Villages } from '@prisma/client';
import { BodyVillageAttackDto, CreateVillageAttackDto, VillageAttackWithPeople } from './dtos/villageAttack.dto';
import { BattleReportService } from './battleReport.service';
import { PeopleService } from '../people/people.service';
import { CreateVillageDto, InputCreateVillageDto, VillageWithBuildingAndPeople } from './dtos/village.dto';
import { BuildingsService } from '../buildings/buildings.service';
import { UsersService } from '../users/user.service';
import { ThrottlerGuard } from '@nestjs/throttler';
import { MapService } from '../map/map.service';
import { PeopleTypesService } from '../people/peopleTypes.service';
import { BuildingTypesService } from '../buildings/buildingTypes.service';
import { UsersConfigService } from '../users/userConfig.service';
import { MapBlocksService } from '../map/mapBlocks.service';
import { MapTiles } from '../map/models/mapTileData.model';
import { MapBlocksWithDecodedTiles } from '../map/models/map.model';
import { VillageNameService } from './villageName.service';

@ApiTags('villages')
@Controller('villages')
@UseGuards(ThrottlerGuard)
@UseGuards(JwtGuard)
@ApiBearerAuth()
export class VillageController {
  constructor(
    private readonly userService: UsersService,
    private readonly userConfigService: UsersConfigService,
    private readonly vilService: VillageService,
    private readonly vilAttackService: VillageAttackService,
    private readonly battleReportService: BattleReportService,
    private readonly peopleService: PeopleService,
    private readonly peopleTypesService: PeopleTypesService,
    private readonly buildingsService: BuildingsService,
    private readonly buildingTypesService: BuildingTypesService,
    private readonly mapService: MapService,
    private readonly mapBlocksService: MapBlocksService,
    private readonly vilNameService: VillageNameService
  ) {}

  /**
   *
   */
  @ApiOperation({
    summary: 'Get user villages with buildings and people or create for new user',
  })
  @Get()
  async getVillages(@UserPayload() user: IUserPayload): Promise<VillageWithBuildingAndPeople[]> {
    const villages = await this.vilService.findAll(user);
    const villagesWithBuildingsAndPeople = await Promise.all(
      villages.map(async (village) => {
        const buildings = await this.buildingsService.findAll(village.id);
        const people = await this.peopleService.findAllAndUpdate(village.id, village.peopleRate, village.maxPeople);
        return {
          ...village,
          buildings: buildings,
          people: people.data,
        } as VillageWithBuildingAndPeople;
      })
    );

    //create a capital village + people and building for this village
    if (villagesWithBuildingsAndPeople.length === 0) {
      //get active map
      const activeMap = await this.mapService.findActiveMap();

      //get userConfig
      const userConfig: UsersConfig = await this.userConfigService.findByUserId(user);

      //create new village with people and buildings
      //get the default tileId for capital village between
      const avaTileIds = [9, 14, 15, 21];
      const tileId = avaTileIds[Math.floor(Math.random() * avaTileIds.length)];
      const capital = true;
      const name = await this.vilNameService.getRandomName();
      villagesWithBuildingsAndPeople.push(
        await this.createVillage(user, activeMap, name, capital, activeMap.nextCoordinate, tileId, userConfig)
      );
    }
    return villagesWithBuildingsAndPeople;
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

    //update map data
    const village = await this.vilService.findOne(user, viId);
    if (~(await this.mapService.updateVillageData(village, { title: body.name }))) {
      throw new BadRequestException('the operation is failed!');
    }

    //update village data
    return this.vilService.updateTitle(user, +viId, body.name);
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Get random name for village',
  })
  @Get('/random-name')
  async getRandomName(): Promise<string> {
    return this.vilNameService.getRandomName();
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
        throw new BadRequestException(`Not available units. pId:${peo.id} `);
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
      //block the user for this cheating
      await this.userService.block(user.id);
      throw new UnauthorizedException();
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

  /**
   *
   */
  @ApiOperation({
    summary: 'Create new village using settler',
  })
  @ApiBody({
    type: InputCreateVillageDto,
  })
  @Put('/new')
  async createNewVillage(
    @UserPayload() user: IUserPayload,
    @Body() body: InputCreateVillageDto
  ): Promise<{ userConfig: UsersConfig; village: VillageWithBuildingAndPeople }> {
    //find capital village
    const capitalVillage = await this.vilService.findCapital(user);
    if (!capitalVillage) {
      throw new UnauthorizedException();
    }

    //check if user has settler available
    const settler = await this.peopleService.findSettlers(capitalVillage.id);
    if (!settler || settler.amount === 0) {
      throw new BadRequestException('No settler detected!');
    }

    //validate if tile is proper to create village
    if (
      !(await this.mapService.validateTileForAddVillage(body.mapId, body.coordinate.convertToString(), body.tileId))
    ) {
      throw new BadRequestException('tile is not suitable for create new village');
    }

    //get userConfig
    let userConfig: UsersConfig = await this.userConfigService.findByUserId(user);

    //check if the tile is conquered with user
    const map = await this.mapService.findOne(body.mapId);
    const block = (await this.mapBlocksService.getBlock(
      map.id,
      body.coordinate.convertToString(),
      'decoded'
    )) as MapBlocksWithDecodedTiles;
    const targetTile = block.tiles.find((tile) => tile.id === body.tileId) as MapTiles;
    if (
      !targetTile ||
      !targetTile.extra ||
      !targetTile.extra.conquer ||
      targetTile.extra.conquer.userConfigId !== userConfig.id
    ) {
      throw new BadRequestException('This tile is not associated with the user.');
    }

    //add new village
    const village = await this.createVillage(user, map, body.title, false, block.coordinate, targetTile.id, userConfig);

    //use settler
    await this.peopleService.useForBuildingOrPeople(capitalVillage.id, [
      {
        peopleTypesId: settler.peopleTypesId,
        value: 1,
      },
    ]);

    //levelup user in userConfig
    userConfig = await this.userConfigService.levelUp(user);

    return { userConfig, village };
  }

  /**
   * creates a new village with associated buildings, people, and other properties.
   *
   * @param user - the user payload that will own the village.
   * @param activeMap - the active map where the village will be created.
   * @param title - the title of the new village.
   * @param capital - indicates whether the village is a capital.
   * @param tileId - the ID of the tile where the village will be placed.
   * @returns the created village, its buildings, and its people
   */
  private async createVillage(
    user: IUserPayload,
    activeMap: Maps,
    title: string,
    capital: boolean,
    coordinate: string,
    tileId: number,
    userConfig: UsersConfig
  ): Promise<VillageWithBuildingAndPeople> {
    //create village
    const createVillageDto: CreateVillageDto = {
      title: title,
      mapId: activeMap.id,
      coordinate: coordinate,
      tileId: tileId,
      capital: capital,
      level: 0,
      defense: 0,
      traps: 0,
      peopleRate: 2,
      maxPeople: 25,
      usersId: user.id,
    };
    const village = await this.vilService.create(user, createVillageDto);

    //create map block for this village
    await this.mapService.addNewBlockWithVillage(activeMap.id, village, userConfig);

    //create people (all types for capital village)
    const peopleTypes = await this.peopleTypesService.findAll();
    const people = await this.peopleService.createPeople(village.id, peopleTypes);

    //create buildings
    const buildingTypes = await this.buildingTypesService.findAll();
    const buildingWithUpdates = await this.buildingsService.createBuildings(village.id, buildingTypes);

    //gather to send to user
    return {
      ...village,
      buildings: buildingWithUpdates,
      people: people,
    } as VillageWithBuildingAndPeople;
  }
}
