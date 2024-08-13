import { BadRequestException, Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { PeopleService } from './people.service';
import { ApiTags, ApiBearerAuth, ApiBody, ApiOperation, ApiQuery, ApiResponse } from '@nestjs/swagger';
import { JwtGuard } from '../auth/jwt.guard';
import { IUserPayload, UserPayload } from 'src/shared/decorators/user-payload.decorator';
import { CreateNewPeopleDTO, GetPeopleWithQueueDTO, PeopleQueueDTO } from './dtos/people.dto';
import { ResourceService } from '../resource/resource.service';
import { PeopleReqsService } from './peopleReqs.service';
import { PeopleQueueService } from './peopleQueue.service';
import { PeopleTypesService } from './peopleTypes.service';
import { BuildingsService } from '../buildings/buildings.service';
import { BuildingTypesService } from '../buildings/buildingTypes.service';
import { CoinService } from '../resource/coin.service';

@ApiTags('People')
@Controller('People')
@UseGuards(JwtGuard)
@ApiBearerAuth()
export class PeopleController {
  constructor(
    private readonly peopleService: PeopleService,
    private readonly peopleTypesService: PeopleTypesService,
    private readonly peopleQueueService: PeopleQueueService,
    private readonly peopleReqService: PeopleReqsService,
    private readonly coinService: CoinService,
    private readonly resourceService: ResourceService,
    private readonly buildingService: BuildingsService,
    private readonly buildingTypesService: BuildingTypesService
  ) {}

  /**
   *
   */
  @ApiOperation({
    summary: 'Get people with queues',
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

    //get people first
    const people = await this.peopleService.findAll(villageId);

    //then get people queue (now it is updated)
    const peopleQueues = await this.peopleQueueService.findAll(villageId);

    const configData = await Promise.all(
      peopleQueues.map(async (queue) => {
        const peopleType = await this.peopleTypesService.findOne({ peopleTypeId: queue.peopleTypesId });
        const allTime = Math.floor(
          Math.abs(new Date(queue.endAt).getTime() - new Date(queue.updatedAt).getTime()) / 1000
        );
        const num = Math.max(Math.floor(allTime / peopleType.time), 0);

        return {
          endAt: queue.endAt,
          updatedAt: queue.updatedAt,
          peopleId: queue.peopleId,
          peopleTypeId: queue.peopleTypesId,
          num,
        } as PeopleQueueDTO;
      })
    );

    return people.data.map((person) => {
      return {
        ...person,
        queue: configData.filter((x) => x.peopleId === person.id),
      };
    });
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Add New People',
  })
  @ApiBody({
    type: CreateNewPeopleDTO,
  })
  @Post()
  async addNewPeople(@UserPayload() user: IUserPayload, @Body() body: CreateNewPeopleDTO): Promise<void> {
    const peopleReqs = await this.peopleReqService.findAllByPeopleType(body.peopleTypeId);

    const coin = await this.coinService.findOneOrCreate(user);
    const resources = await this.resourceService.findAll(user);
    const unemployed = await this.peopleService.findUnemployed(body.villageId);

    const barrackType = await this.buildingTypesService.findOne({ buildingName: 'barracks' });
    const barracksBuilding = await this.buildingService.findOne(body.villageId, { buildingTypeId: barrackType.id });

    //check if user has enough coin, resources, unemployed people and building requirement
    //coin
    const coinReq = peopleReqs.find((x) => x.type === 'coin');
    if (coin.amount < coinReq.value * body.num) {
      throw new BadRequestException('Not enough coins!');
    }

    //resources
    resources.data.forEach((res) => {
      const type = peopleReqs.find((x) => x.resourceTypesId === res.resourceTypesId);
      if (type) {
        if (res.amount < type.value * body.num) {
          throw new BadRequestException('Not enough resources!');
        }
      }
    });

    //building
    const barracksNeeds = peopleReqs.find((x) => x.buildingTypesId === barrackType.id);
    if (barracksNeeds) {
      if (barracksBuilding.level < barracksNeeds.value) {
        throw new BadRequestException('Not enough barracks level!');
      }
    }

    //unemployed
    if (unemployed.amount < body.num) {
      throw new BadRequestException('Not enough unemployed people!');
    }

    //burn coins
    await this.coinService.updateAmount(user, 'sub', coinReq.value);

    //burn required resources
    await this.resourceService.useForBuildingOrPeople(
      user,
      peopleReqs
        .filter((x) => x.resourceTypesId !== undefined)
        .map((x) => {
          return {
            resourceTypesId: x.resourceTypesId,
            value: x.value,
          };
        })
    );

    //use unemployed people
    await this.peopleService.useForBuildingOrPeople(
      body.villageId,
      peopleReqs
        .filter((x) => x.peopleTypesId !== undefined)
        .map((x) => {
          return {
            peopleTypesId: x.peopleTypesId,
            value: x.value,
          };
        })
    );

    //create request for change people type
    await this.peopleQueueService.createRequest(body.villageId, body.peopleId, body.peopleTypeId, body.num);
  }
}
