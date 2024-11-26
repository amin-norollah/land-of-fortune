import { BadRequestException, Body, Controller, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { BuildingsService } from './buildings.service';
import { BuildingReqsService } from './buildingReqs.service';
import { BuildingTypesService } from './buildingTypes.service';
import { BuildingGiftsService } from './buildingGifts.service';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiBody, ApiQuery } from '@nestjs/swagger';
import { JwtGuard } from '../auth/jwt.guard';
import { BuildingsWithUpdateRequests, ClaimUpdateDto, CreateBuildingUpdateDto } from './models/building.model';
import { IUserPayload, UserPayload } from 'src/shared/decorators/user-payload.decorator';
import { VillageService } from '../village/village.service';
import { ResourceService } from '../resource/resource.service';
import { PeopleService } from '../people/people.service';
import { BuildingUpdate } from '@prisma/client';
import { CoinService } from '../resource/coin.service';
import { UsersConfigService } from '../users/userConfig.service';
import { IsIntPipe } from 'src/shared/pipes/isIntPipe.pipe';
import { ResourceWithConsumption } from '../resource/dtos/resource.dto';

@ApiTags('buildings')
@Controller('buildings')
@UseGuards(JwtGuard)
@ApiBearerAuth()
export class BuildingsController {
  constructor(
    private readonly userConfigService: UsersConfigService,
    private readonly villageService: VillageService,
    private readonly buildingsService: BuildingsService,
    private readonly buildingReqsService: BuildingReqsService,
    private readonly buildingTypesService: BuildingTypesService,
    private readonly buildingGiftsService: BuildingGiftsService,
    private readonly coinService: CoinService,
    private readonly resourceService: ResourceService,
    private readonly peopleService: PeopleService
  ) {}

  /**
   *
   */
  @ApiOperation({
    summary: 'Create a new building upgrade request',
  })
  @ApiBody({
    type: CreateBuildingUpdateDto,
  })
  @Post()
  async createBuildingUpdate(
    @UserPayload() user: IUserPayload,
    @Body() body: CreateBuildingUpdateDto
  ): Promise<BuildingUpdate> {
    //check if user has access to village
    const village = await this.villageService.findOne(user.configId, body.vilId);
    if (!village) {
      throw new BadRequestException('The requested village does not belong to the user.');
    }

    //get building and building requirements for update
    const building = await this.buildingsService.findOne(body.vilId, {
      buildingId: body.buildingId,
    });
    if (!building) {
      throw new BadRequestException('The building is not found.');
    }

    const buildingReqs = await this.buildingReqsService.findOne(building.buildingTypeId);

    //check if building has no other updates
    if (building.buildingUpdate) {
      throw new BadRequestException('The building is currently being updated.');
    }

    //check if user has enough resource for request
    //and calculate correct values to used for upgrade
    const userResources = (await this.resourceService.findAll(user.configId)).data;
    const userCoin = await this.coinService.findOneOrCreate(user.configId);
    if (!userCoin) {
      throw new BadRequestException('User coins not found!');
    }
    const villagePeople = await this.peopleService.findAll(body.vilId);

    for (const req of buildingReqs) {
      switch (req.type) {
        case 'coin':
          req.value = this.getReqValue(req.value, building.level + 1);
          if (userCoin.amount < req.value) {
            throw new BadRequestException('Insufficient coins for this update.');
          }
          break;
        case 'resource':
          const resource = userResources.find(
            (res: ResourceWithConsumption) => res.resourceTypesId === req.resourceTypesId
          );
          req.value = this.getReqValue(req.value, building.level + 1);
          if (resource!.amount < req.value) {
            throw new BadRequestException('Insufficient resources for this update.');
          }
          break;
        case 'people':
          const person = villagePeople.find((p) => p.peopleTypesId === req.peopleTypesId);
          req.value = this.getReqValue(req.value, building.level + 1);
          if (person!.amount - person!.block - person!.training < req.value) {
            throw new BadRequestException('Insufficient people for this update.');
          }
          break;
      }
    }

    //reduce coins
    await this.coinService.updateAmount(user.configId, 'sub', buildingReqs.find((x) => x.type === 'coin')!.value);

    //reduce resources
    await this.resourceService.useForBuildingOrPeople(
      user.configId,
      buildingReqs
        .filter((x) => x.type === 'resource')
        .map((x) => ({
          resourceTypesId: x.resourceTypesId,
          value: x.value,
        }))
    );

    //reduce people
    for (const req of buildingReqs) {
      if (req.type === 'people') {
        const targetPeople = await this.peopleService.findOneByPeopleTypeId(body.vilId, req.peopleTypesId);
        if (targetPeople) {
          await this.peopleService.dismissUnits(body.vilId, targetPeople?.id, req.value);
        }
      }
    }

    //get related building type
    const buildingTypes = (await this.buildingTypesService.findAll()).find((x) => x.id === building.buildingTypeId);

    //create new request for update building
    const time = this.getReqValue(buildingTypes!.time, building.level + 1);

    return this.buildingsService.applyNewUpdate(body.vilId, body.buildingId, time);
  }

  /**
   *
   */
  private getReqValue(value: number, level: number) {
    return Math.floor(level > 1 ? value * (level - 1) + value * Math.pow(1.1, level) : value * level);
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Complete building update and claim gifts',
  })
  @ApiQuery({
    name: 'villageId',
    required: true,
    description: 'The id of village',
  })
  @ApiBody({
    type: ClaimUpdateDto,
  })
  @Put('/:id')
  async claimBuildingUpdate(
    @UserPayload() user: IUserPayload,
    @Param('id', new IsIntPipe()) _buildingId: number,
    @Body() body: ClaimUpdateDto
  ): Promise<void> {
    const vilId = +body.vilId;
    const purchase = body.purchase;
    const buildingId = +_buildingId;

    //guards
    if (!vilId || !buildingId || vilId <= 0 || buildingId <= 0) {
      throw new BadRequestException('Village ID or Building ID is invalid.');
    }

    //get building
    const building = await this.buildingsService.findOne(vilId, {
      buildingId: buildingId,
    });
    if (!building || !building.buildingUpdate) {
      throw new BadRequestException('No building found for update.');
    }

    //check for be completed
    if (!purchase) {
      const time = Date.now() - new Date(building.buildingUpdate.finishAt).getTime();
      if (time < 0) {
        throw new BadRequestException('Building is not completed yet!');
      }
    } else {
      //check to have enough coins and burn coins
      const co = await this.coinService.findOneOrCreate(user.configId);
      const targetCoin = (building.level + 1) * 1000;
      if (!co || targetCoin > co.amount) {
        throw new BadRequestException('Not enough coins!');
      }
      await this.coinService.updateAmount(user.configId, 'sub', targetCoin);
    }

    //proceed the claim gifts
    await this.processClaimingBuildings(user, building);
  }

  /**
   *
   */
  async processClaimingBuildings(user: IUserPayload, building: BuildingsWithUpdateRequests) {
    //get related building gift
    const gifts = (await this.buildingGiftsService.findAll()).filter(
      (x) => x.buildingTypesId === building.buildingTypeId
    );

    //remove building update and add level
    const updatedBuilding = await this.buildingsService.completeUpdateRequest(
      building.villageId,
      building.id,
      building.buildingUpdate!.id
    );

    //clear user villages from cache to get it again
    await this.villageService.removeUserVillageFromCache(user.configId);

    //apply gifts
    //coin
    const coinGiftRate = gifts.find((x) => x.type === 'coin')?.value;

    if (coinGiftRate) {
      await this.coinService.updateRates(user.configId, this.getReqValue(coinGiftRate, building.level + 1));
    }

    //resources and max resources
    const resourceGiftsAndMaxResources = gifts
      .filter((x) => x.type === 'resource' || x.type === 'maxResource')
      .reduce((acc: any, gift) => {
        const existingGift: any = acc.find((g: any) => g.typeId === gift.resourceTypesId);
        const value = this.getReqValue(gift.value, building.level + 1);
        if (existingGift) {
          if (gift.type === 'resource') {
            existingGift.rate += value;
          } else if (gift.type === 'maxResource') {
            existingGift.max += value;
          }
        } else {
          acc.push({
            typeId: gift.resourceTypesId,
            rate: gift.type === 'resource' ? value : 0,
            max: gift.type === 'maxResource' ? value : 0,
          });
        }
        return acc;
      }, []);

    if (resourceGiftsAndMaxResources.length > 0) {
      await this.resourceService.updateRatesAndMax(user.configId, resourceGiftsAndMaxResources);
    }

    //village defense
    const defenseExtraRate = gifts.find((x) => x.type === 'defense')?.value;
    if (defenseExtraRate)
      await this.villageService.updateOne(user.configId, building.villageId, {
        defense: this.getReqValue(defenseExtraRate, building.level + 1),
      });

    //village traps
    const trapsExtraRate = gifts.find((x) => x.type === 'traps')?.value;
    if (trapsExtraRate)
      await this.villageService.updateOne(user.configId, building.villageId, {
        traps: this.getReqValue(trapsExtraRate, building.level + 1),
      });

    //village max people
    const maxPeopleExtraRate = gifts.find((x) => x.type === 'maxPeople')?.value;
    if (maxPeopleExtraRate)
      await this.villageService.updateOne(user.configId, building.villageId, {
        maxPeople: this.getReqValue(maxPeopleExtraRate, building.level + 1),
      });

    //user level progress in userConfig
    await this.userConfigService.levelProgress({ userId: user.id }, 15);

    return updatedBuilding;
  }
}
