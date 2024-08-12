import { BadRequestException, Body, Controller, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { BuildingsService } from './buildings.service';
import { BuildingReqsService } from './buildingReqs.service';
import { BuildingTypesService } from './buildingTypes.service';
import { BuildingGiftsService } from './buildingGifts.service';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiBody, ApiQuery } from '@nestjs/swagger';
import { JwtGuard } from '../auth/jwt.guard';
import { CreateBuildingUpdateDto } from './models/building.model';
import { IUserPayload, UserPayload } from 'src/shared/decorators/user-payload.decorator';
import { VillageService } from '../village/village.service';
import { ResourceService } from '../resource/resource.service';
import { PeopleService } from '../people/people.service';

@ApiTags('buildings')
@Controller('buildings')
@UseGuards(JwtGuard)
@ApiBearerAuth()
export class BuildingsController {
  constructor(
    private readonly villageService: VillageService,
    private readonly buildingsService: BuildingsService,
    private readonly buildingReqsService: BuildingReqsService,
    private readonly buildingTypesService: BuildingTypesService,
    private readonly buildingGiftsService: BuildingGiftsService,
    private readonly resourceService: ResourceService,
    private readonly peopleService: PeopleService
  ) {}

  //   /**
  //    *
  //    */
  //   @ApiOperation({
  //     summary: 'Get villages building',
  //   })
  //   @Get()
  //   async getBuilding(userid) {

  //     return await this.buildingsService.findAll(user);
  //   }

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
  async createBuildingUpdate(@UserPayload() user: IUserPayload, @Body() body: CreateBuildingUpdateDto): Promise<void> {
    //check if user has access to village
    const village = await this.villageService.findOne(user, body.vilId);
    if (!village) {
      throw new BadRequestException('The requested village does not belong to the user.');
    }

    //get building and building requirements for update
    const building = await this.buildingsService.findOne(body.vilId, {
      buildingId: body.buildingId,
    });
    const buildingReqs = (await this.buildingReqsService.findAll()).filter(
      (x) => x.buildingTypesId === building.buildingTypeId
    );

    //get related building type
    const buildingTypes = (await this.buildingTypesService.findAll()).find((x) => x.id === building.buildingTypeId);

    //check if building has no other upgrades
    if (building.buildingUpdate) {
      throw new BadRequestException('The building is currently being updated.');
    }

    //check if user has enough resource for request
    //and calculate correct values to used for upgrade
    const userResources = (await this.resourceService.findAll(user)).data;
    const villagePeople = (await this.peopleService.findAll(body.vilId)).data;

    for (const req of buildingReqs) {
      if (req.resourceTypesId) {
        const resource = userResources.find((res) => res.resourceTypesId === req.resourceTypesId);
        req.value = this.getReqValue(req.value, building.level, buildingTypes.factor);
        if (resource.amount < req.value) {
          throw new BadRequestException('Insufficient resources for this update.');
        }
      } else if (req.peopleTypesId) {
        const person = villagePeople.find((p) => p.peopleTypesId === req.peopleTypesId);
        req.value = this.getReqValue(req.value, building.level, buildingTypes.factor);
        if (person.amount < req.value) {
          throw new BadRequestException('Insufficient people for this update.');
        }
      }
    }

    //reduce resources
    await this.resourceService.useForBuildingOrPeople(
      user,
      buildingReqs
        .filter((x) => x.resourceTypesId !== undefined && x.resourceTypesId !== null)
        .map((x) => {
          return {
            resourceTypesId: x.resourceTypesId,
            value: x.value,
          };
        })
    );

    //reduce people
    await this.peopleService.useForBuildingOrPeople(
      body.vilId,
      buildingReqs
        .filter((x) => x.peopleTypesId !== undefined && x.peopleTypesId !== null)
        .map((x) => {
          return {
            peopleTypesId: x.peopleTypesId,
            value: x.value,
          };
        })
    );

    //update building
    const time = this.getReqValue(buildingTypes.time, building.level, buildingTypes.factor);
    await this.buildingsService.applyNewUpdate(body.vilId, body.buildingId, time);
  }

  private getReqValue(value: number, level: number, factor: number) {
    return Math.floor(value + value * factor * (level - 1));
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Complete building upgrade and claim gifts',
  })
  @ApiQuery({
    name: 'villageId',
    required: true,
    description: 'The id of village',
  })
  @Put('/:id')
  async claimBuildingUpdate(
    @UserPayload() user: IUserPayload,
    @Param('id') buildingId: string,
    @Query() query
  ): Promise<void> {
    //get building
    const building = await this.buildingsService.findOne(+query.villageId, {
      buildingId: +buildingId,
    });

    if (!building || !building.buildingUpdate) {
      throw new BadRequestException('No building found for update.');
    }

    //get related building gift
    const gifts = (await this.buildingGiftsService.findAll()).filter(
      (x) => x.buildingTypesId === building.buildingTypeId
    );

    //remove building update
    await this.buildingsService.removeUpdateRequest(building.id, building.buildingUpdate.id);

    //apply gifts
    await this.resourceService.updateRates(
      user,
      gifts
        .filter((x) => x.resourceTypesId)
        .map((x) => {
          return {
            resId: x.id,
            rate: x.value,
          };
        })
    );
    await this.peopleService.updateRates(
      building.villageId,
      gifts
        .filter((x) => x.peopleTypesId)
        .map((x) => {
          return {
            typeId: x.id,
            rate: x.value,
          };
        })
    );
  }
}
