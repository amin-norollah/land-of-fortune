import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Post,
  Query,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { PeopleService } from './people.service';
import { ApiTags, ApiBearerAuth, ApiBody, ApiOperation, ApiQuery, ApiResponse } from '@nestjs/swagger';
import { JwtGuard } from '../auth/jwt.guard';
import { IUserPayload, UserPayload } from 'src/shared/decorators/user-payload.decorator';
import {
  CreateNewPeopleDTO,
  CreateNewSettlerDTO,
  DismissedUnitsDTO,
  GetPeopleWithQueueDTO,
  GetSettlerWithQueueDTO,
  PeopleQueueDTO,
} from './dtos/people.dto';
import { ResourceService } from '../resource/resource.service';
import { PeopleReqsService } from './peopleReqs.service';
import { PeopleQueueService } from './peopleQueue.service';
import { PeopleTypesService } from './peopleTypes.service';
import { BuildingsService } from '../buildings/buildings.service';
import { BuildingTypesService } from '../buildings/buildingTypes.service';
import { CoinService } from '../resource/coin.service';
import { UsersConfigService } from '../users/userConfig.service';
import { VillageService } from '../village/village.service';
import { UsersService } from '../users/user.service';
import { ThrottlerGuard } from '@nestjs/throttler';
import { ResourceTypesService } from '../resource/resourceTypes.service';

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
    private readonly peopleQueueService: PeopleQueueService,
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
    summary: 'Get people with queues without settlers, unemployed and workers',
  })
  @ApiQuery({
    name: 'villageId',
    required: true,
    description: 'The id of village',
  })
  @ApiResponse({
    type: GetPeopleWithQueueDTO,
  })
  @Get()
  async getQueues(@UserPayload() user: IUserPayload, @Query() query): Promise<GetPeopleWithQueueDTO[]> {
    const villageId = +query.villageId;

    //fetch in parallel
    const [people, peopleQueues, peopleTypes] = await Promise.all([
      this.peopleService.findAll(villageId),
      this.peopleQueueService.findAll(villageId),
      this.peopleTypesService.findAll(),
    ]);

    //map people to include queue data
    const unemployedType = peopleTypes.find((x) => x.name === 'unemployed');
    const workerType = peopleTypes.find((x) => x.name === 'worker');
    const settlerType = peopleTypes.find((x) => x.name === 'settler');
    return people.data
      .filter(
        (x) =>
          x.peopleTypesId !== unemployedType!.id &&
          x.peopleTypesId !== workerType!.id &&
          x.peopleTypesId !== settlerType!.id
      )
      .map((person) => {
        const queue = peopleQueues.length > 0 ? peopleQueues.find((x) => x.peopleId === person.id) : undefined;

        if (queue) {
          return {
            ...person,
            queue: {
              num: queue.num,
              createdAt: queue.createdAt,
            } as PeopleQueueDTO,
          };
        } else {
          return {
            ...person,
            queue: undefined,
          };
        }
      })
      .sort((a, b) => a.peopleTypesId - b.peopleTypesId);
  }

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
  async addNewUnits(
    @UserPayload() user: IUserPayload,
    @Body() body: CreateNewPeopleDTO
  ): Promise<PeopleQueueDTO | undefined> {
    //fetch in parallel
    const [peopleReqs, coin, resources, unemployed, barrackType] = await Promise.all([
      this.peopleReqService.findAllByPeopleType(body.peopleTypeId),
      this.coinService.findOneOrCreate(user.configId),
      this.resourceService.findAll(user.configId),
      this.peopleService.findUnemployed(body.villageId),
      this.buildingTypesService.findOne({ buildingName: 'barracks' }),
    ]);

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
    if (!unemployed || unemployed.amount < body.num) {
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
        .map((x) => {
          return {
            resourceTypesId: x.resourceTypesId!,
            value: x.value * body.num,
            consume: x.type === 'food' ? body.num : undefined, //add food consumption
          };
        })
    );

    //use unemployed people (fixed to 1)
    await this.peopleService.useForBuildingOrPeople(body.villageId, [
      {
        peopleTypesId: unemployed.peopleTypesId,
        value: body.num,
      },
    ]);

    //create request for change people type
    const queue = await this.peopleQueueService.createRequest(
      body.villageId,
      body.peopleId,
      body.peopleTypeId,
      body.num
    );

    if (queue) {
      const _queue: PeopleQueueDTO = {
        num: queue.num,
        createdAt: queue.createdAt,
      };

      return _queue;
    }
    return undefined;
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Get settler with queue',
  })
  @ApiQuery({
    name: 'villageId',
    required: true,
    description: 'The id of village',
  })
  @ApiResponse({
    type: GetSettlerWithQueueDTO,
  })
  @Get('/settler')
  async getSettlerQueues(@UserPayload() user: IUserPayload, @Query() query): Promise<GetSettlerWithQueueDTO> {
    const villageId = +query.villageId;

    //settler type
    const settlerType = await this.peopleTypesService.findOne({ peopleName: 'settler' });
    if (!settlerType) {
      throw new BadRequestException('No settler type found!');
    }

    //get settler
    const settler = await this.peopleService.findOneByPeopleTypeId(villageId, settlerType.id);

    //guard
    if (!settler) {
      throw new BadRequestException('This village is not capital.');
    }

    //settler queue
    const settlerQueue = await this.peopleQueueService.findOne(villageId, settlerType.id);

    if (settlerQueue) {
      return {
        ...settler,
        queue: {
          num: settlerQueue.num,
          createdAt: settlerQueue.createdAt,
        },
      };
    } else {
      return {
        ...settler,
        queue: undefined,
      };
    }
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
  async addNewSettler(
    @UserPayload() user: IUserPayload,
    @Body() body: CreateNewSettlerDTO
  ): Promise<PeopleQueueDTO | undefined> {
    const villageId = +body.villageId;

    //fetch in parallel
    const [settlerType, coin, resources, unemployed, userConfig] = await Promise.all([
      this.peopleTypesService.findOne({ peopleName: 'settler' }),
      this.coinService.findOneOrCreate(user.configId),
      this.resourceService.findAll(user.configId),
      this.peopleService.findUnemployed(villageId),
      this.userConfigService.findByUserId(user),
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
    const settlerQueue = await this.peopleQueueService.findOne(villageId, settlerType.id);
    if (settler.amount > 0 || settlerQueue) {
      throw new BadRequestException('Creating multiple settlers is not allowed!');
    }

    //get settler reqs
    const settlerReqs = await this.peopleReqService.findAllByPeopleType(settlerType.id);

    //check if user has enough coin, resources, unemployed people and building requirement
    //coin
    const coinReq = settlerReqs.find((x) => x.type === 'coin');
    if (!coin || !coinReq || coin.amount < coinReq.value * userConfig.level) {
      throw new BadRequestException('Not enough coins!');
    }

    //resources
    resources.data.forEach((res) => {
      const type = settlerReqs.find((x) => x.resourceTypesId === res.resourceTypesId);
      if (type) {
        if (res.amount < type.value * userConfig.level) {
          throw new BadRequestException('Not enough resources!');
        }
      }
    });

    //unemployed (fixed to 1)
    if (!unemployed || unemployed.amount < 1) {
      throw new BadRequestException('Not enough unemployed people!');
    }

    //burn coins
    await this.coinService.updateAmount(user.configId, 'sub', coinReq.value * userConfig.level);

    //burn required resources
    await this.resourceService.useForBuildingOrPeople(
      user.configId,
      settlerReqs
        .filter((x) => x.resourceTypesId !== undefined)
        .map((x) => {
          return {
            resourceTypesId: x.resourceTypesId!,
            value: x.value * userConfig.level,
          };
        })
    );

    //use unemployed people (fixed to 1)
    await this.peopleService.useForBuildingOrPeople(villageId, [
      {
        peopleTypesId: unemployed.peopleTypesId,
        value: 1,
      },
    ]);

    //create request for change people type
    const queue = await this.peopleQueueService.createRequest(villageId, settler.id, settler.peopleTypesId, 1);

    if (queue) {
      return {
        num: queue.num,
        createdAt: queue.createdAt,
      };
    }
    return undefined;
  }

  //TODO: using for settler
  private getReqValue(value: number, level: number) {
    return Math.floor(level > 1 ? value * level + value * Math.pow(1.1, level) : value * level);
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
