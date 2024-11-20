import {
  BadRequestException,
  Body,
  Controller,
  Param,
  Post,
  Put,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { PeopleService } from './people.service';
import { ApiTags, ApiBearerAuth, ApiBody, ApiOperation } from '@nestjs/swagger';
import { JwtGuard } from '../auth/jwt.guard';
import { IUserPayload, UserPayload } from 'src/shared/decorators/user-payload.decorator';
import { CreateNewPeopleDTO, CreateNewSettlerDTO, DismissedUnitsDTO } from './dtos/people.dto';
import { ResourceService } from '../resource/resource.service';
import { PeopleReqsService } from './peopleReqs.service';
import { PeopleTypesService } from './peopleTypes.service';
import { BuildingsService } from '../buildings/buildings.service';
import { BuildingTypesService } from '../buildings/buildingTypes.service';
import { CoinService } from '../resource/coin.service';
import { UsersConfigService } from '../users/userConfig.service';
import { VillageService } from '../village/village.service';
import { UsersService } from '../users/user.service';
import { ThrottlerGuard } from '@nestjs/throttler';
import { ResourceTypesService } from '../resource/resourceTypes.service';
import { IsIntPipe } from 'src/shared/pipes/isIntPipe.pipe';

@ApiTags('people')
@Controller('people')
@UseGuards(JwtGuard)
@UseGuards(ThrottlerGuard)
@ApiBearerAuth()
export class PeopleController {
  constructor(
    private readonly userService: UsersService,
    private readonly userConfigService: UsersConfigService,
    private readonly villageService: VillageService,
    private readonly peopleService: PeopleService,
    private readonly peopleTypesService: PeopleTypesService,
    private readonly peopleReqService: PeopleReqsService,
    private readonly coinService: CoinService,
    private readonly resourceService: ResourceService,
    private readonly resourceTypeService: ResourceTypesService,
    private readonly buildingService: BuildingsService,
    private readonly buildingTypesService: BuildingTypesService
  ) {}

  /**
   *
   */
  @ApiOperation({
    summary: 'Add new military units',
  })
  @ApiBody({
    type: CreateNewPeopleDTO,
  })
  @Post()
  async addNewUnits(@UserPayload() user: IUserPayload, @Body() body: CreateNewPeopleDTO): Promise<void> {
    //fetch in parallel
    const [village, peopleReqs, coin, resources, barrackType] = await Promise.all([
      this.villageService.findOne(user.configId, body.villageId),
      this.peopleReqService.findAllByPeopleType(body.peopleTypeId),
      this.coinService.findOneOrCreate(user.configId),
      this.resourceService.findAll(user.configId),
      this.buildingTypesService.findOne({ buildingName: 'barracks' }),
    ]);

    if (!village) {
      throw new BadRequestException('No village detected');
    }

    if (!barrackType) {
      throw new BadRequestException('barracks-level');
    }

    const barracksBuilding = await this.buildingService.findOne(body.villageId, { buildingTypeId: barrackType.id });

    /////////////////////////
    /////////////////////////
    //guards

    //check if user has enough coin, resources, unemployed people and building requirement
    //coin
    const coinReq = peopleReqs.find((x) => x.type === 'coin');
    if (!coin || !coinReq || coin.amount < coinReq.value * body.num) {
      throw new BadRequestException('coin');
    }

    //resources
    peopleReqs.forEach((resReq) => {
      if (resReq.resourceTypesId) {
        const res = resources.data.find((x) => x.resourceTypesId === resReq.resourceTypesId);
        if (res && res.amount < resReq.value * body.num) {
          throw new BadRequestException('resource');
        }
      }
    });

    //food rate
    const foodResType = await this.resourceTypeService.findOne({ resourceName: 'food' });
    const foodRes = resources.data.find((x) => x.resourceTypesId === foodResType!.id);
    if (!foodRes || foodRes.rate - (foodRes.consumption?.value || 0) < body.num) {
      throw new BadRequestException('food-rate');
    }

    //building
    const barracksNeeds = peopleReqs.find((x) => x.buildingTypesId === barrackType.id);
    if (barracksNeeds) {
      if (!barracksBuilding || barracksBuilding.level < barracksNeeds.value) {
        throw new BadRequestException('barracks-level');
      }
    }

    //unemployed
    const allPeople = await this.peopleService.findAll(body.villageId);
    const availablePeople = village.maxPeople - allPeople.reduce((acc, p) => acc + p.amount, 0);
    if (availablePeople < body.num) {
      throw new BadRequestException('unemployed-people');
    }

    /////////////////////////
    /////////////////////////
    //burn coins
    await this.coinService.updateAmount(user.configId, 'sub', coinReq.value * body.num);

    //burn required resources
    await this.resourceService.useForBuildingOrPeople(
      user.configId,
      peopleReqs
        .filter((x) => x.type === 'resource')
        .map((x) => ({
          resourceTypesId: x.resourceTypesId!,
          value: x.value * body.num,
          consume: x.type === 'food' ? body.num : undefined, //add food consumption
        }))
    );

    //consume food
    if (!(await this.resourceService.updateConsumptions(user.configId, foodResType!.id, 'add', body.num))) {
      throw new BadRequestException('Cannot consume food for this training!');
    }

    await this.peopleService.trainPeople(body.villageId, { peopleId: body.peopleId, num: body.num });
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Add new settler unit',
  })
  @ApiBody({
    type: CreateNewSettlerDTO,
  })
  @Post('/settler')
  async addNewSettler(@UserPayload() user: IUserPayload, @Body() body: CreateNewSettlerDTO): Promise<void> {
    const villageId = +body.villageId;

    //fetch in parallel
    const [settlerType, coin, resources, userConfig] = await Promise.all([
      this.peopleTypesService.findOne({ peopleName: 'settler' }),
      this.coinService.findOneOrCreate(user.configId),
      this.resourceService.findAll(user.configId),
      this.userConfigService.findOne({ userId: user.id }),
    ]);

    //guard
    if (!settlerType) {
      throw new BadRequestException('No settler type found!');
    }
    if (!userConfig) {
      throw new BadRequestException('No user config found!');
    }

    //should have no settler in progress or available
    const settler = await this.peopleService.findSettlers(villageId);
    if (!settler) {
      throw new BadRequestException('This village is not capital.');
    }
    if (settler.amount > 0) {
      throw new BadRequestException('Creating multiple settlers is not allowed!');
    }

    //get settler reqs
    const settlerReqs = await this.peopleReqService.findAllByPeopleType(settlerType.id);

    //check if user has enough coin, resources, unemployed people and building requirement
    //coin
    const coinReq = settlerReqs.find((x) => x.type === 'coin');
    if (!coin || !coinReq || coin.amount < coinReq.value * userConfig.conquered) {
      throw new BadRequestException('coin');
    }

    //resources
    settlerReqs.forEach((resReq) => {
      if (resReq.resourceTypesId) {
        const res = resources.data.find((x) => x.resourceTypesId === resReq.resourceTypesId);
        if (res && res.amount < resReq.value * userConfig.conquered) {
          throw new BadRequestException('resource');
        }
      }
    });

    //burn coins
    await this.coinService.updateAmount(user.configId, 'sub', coinReq.value * userConfig.conquered);

    //burn required resources
    await this.resourceService.useForBuildingOrPeople(
      user.configId,
      settlerReqs
        .filter((x) => x.type === 'resource')
        .map((x) => ({
          resourceTypesId: x.resourceTypesId!,
          value: x.value * userConfig.conquered,
        }))
    );

    //add training people
    await this.peopleService.trainPeople(villageId, { peopleId: settler.id, num: 1 });
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Complete settler unit using coins',
  })
  @ApiBody({
    type: CreateNewSettlerDTO,
  })
  @Put('/settler/complete/:villageId')
  async completeSettler(
    @UserPayload() user: IUserPayload,
    @Param('villageId', new IsIntPipe()) viId: number
  ): Promise<void> {
    //user config
    const userConfig = await this.userConfigService.findOne({ userId: user.id });
    if (!userConfig) {
      throw new BadRequestException('No user config found!');
    }

    //village
    const village = await this.villageService.findOne(user.configId, +viId);
    if (!village) {
      throw new BadRequestException('No village found!');
    }

    //check coins
    const needs = 12000 * userConfig.conquered;
    const coin = await this.coinService.findOneOrCreate(user.configId);
    if (!coin || coin.amount < needs) {
      throw new BadRequestException('Not enough coins!');
    }

    //burn coins
    await this.coinService.updateAmount(user.configId, 'sub', needs);

    //complete settler process
    await this.peopleService.completeSettlerWithCoins(village.id);
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Dismiss the people',
  })
  @ApiBody({
    type: DismissedUnitsDTO,
  })
  @Post('/dismiss')
  async dismiss(@UserPayload() user: IUserPayload, @Body() body: DismissedUnitsDTO): Promise<void> {
    const villageId = +body.villageId;
    const peopleId = +body.peopleId;
    const num = +body.num;

    //check if user has access to this village
    const village = await this.villageService.findOne(user.configId, villageId);
    if (!village) {
      //block the user for this cheating
      await this.userService.block(user.id);
      throw new UnauthorizedException();
    }

    //check if user has enough warriors
    const target = await this.peopleService.findOneByPeopleId(villageId, peopleId);
    if (!target || target.amount - target.block < num) {
      throw new BadRequestException('Insufficient units to dismiss.');
    }

    if (!(await this.peopleService.dismissUnits(villageId, peopleId, num))) {
      throw new BadRequestException('Cannot dismiss unit! no unemployed found.');
    }
  }
}
