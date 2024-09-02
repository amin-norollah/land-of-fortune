import { Controller, Get, Inject, UseGuards } from '@nestjs/common';
import { ConfigService } from 'src/shared/services/config.service';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ResourceTypesService } from '../resource/resourceTypes.service';
import { JwtGuard } from '../auth/jwt.guard';
import { BuildingGiftsService } from '../buildings/buildingGifts.service';
import { PeopleTypesService } from '../people/peopleTypes.service';
import { PeopleReqsService } from '../people/peopleReqs.service';
import { BuildingTypesService } from '../buildings/buildingTypes.service';
import { BuildingReqsService } from '../buildings/buildingReqs.service';
import { userPrefixArray } from 'src/shared/types/userPrefix.type';
import {
  ResponsePeopleTypesDto,
  ResponsePeopleReqsDto,
  ResponseBuildingTypesDto,
  ResponseBuildingGiftsDto,
  ResponseBuildingReqsDto,
  ResponseMapTileUpgradeBenefitsDto,
} from './models/config.dto';
import { MapTileUpgradeBenefitsService } from '../map/mapTileUpgradeBenefits.service';

@ApiTags('configs')
@Controller('configs')
@UseGuards(JwtGuard)
@ApiBearerAuth()
export class ConfigController {
  cacheTTL: number = 30000;
  constructor(
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private readonly configService: ConfigService,
    private readonly resourceTypesService: ResourceTypesService,
    private readonly peopleTypesService: PeopleTypesService,
    private readonly peopleReqsService: PeopleReqsService,
    private readonly buildingTypesService: BuildingTypesService,
    private readonly buildingGiftsService: BuildingGiftsService,
    private readonly buildingReqsService: BuildingReqsService,
    private readonly mapTileUpgradeTypesService: MapTileUpgradeBenefitsService
  ) {
    this.cacheTTL = +configService.get<string>('CONFIG_CACHE_TTL');
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Get All needed config at start time of front-end',
  })
  @Get('statics')
  async getAllResources() {
    const cache = await this.cacheManager.get('allConfigs');
    if (cache) return cache;

    const [resourceTypes, peopleTypes, peopleReqs, buildingTypes, buildingGifts, buildingReqs, mapTileUpgradeBenefits] =
      await Promise.all([
        this.resourceTypesService.findAll(),
        this.peopleTypesService.findAll(),
        this.peopleReqsService.findAll(),
        this.buildingTypesService.findAll(),
        this.buildingGiftsService.findAll(),
        this.buildingReqsService.findAll(),
        this.mapTileUpgradeTypesService.findAll(),
      ]);

    const result = {
      userPrefix: userPrefixArray,
      resourceTypes: resourceTypes,
      peopleTypes: peopleTypes.map((item) => {
        return {
          id: item.id,
          na: item.name,
          ty: item.type,
          at: item.attack,
          de: item.defense,
          sp: item.speed,
          ti: item.time,
          fo: item.food,
        } as ResponsePeopleTypesDto;
      }),
      peopleReqs: peopleReqs.map((item) => {
        return {
          id: item.id,
          val: item.value,
          typ: item.type,
          pTId: item.peopleTypesId,
          rTId: item.resourceTypesId || undefined,
          bTId: item.buildingTypesId || undefined,
        } as ResponsePeopleReqsDto;
      }),
      buildingTypes: buildingTypes.map((item) => {
        return {
          id: item.id,
          na: item.name,
          ti: item.time,
        } as ResponseBuildingTypesDto;
      }),
      buildingGifts: buildingGifts.map((item) => {
        return {
          id: item.id,
          va: item.value,
          typ: item.type,
          bTId: item.buildingTypesId,
          rTId: item.resourceTypesId || undefined,
          pTId: item.peopleTypesId || undefined,
        } as ResponseBuildingGiftsDto;
      }),
      buildingReqs: buildingReqs.map((item) => {
        return {
          id: item.id,
          va: item.value,
          typ: item.type,
          bTId: item.buildingTypesId,
          rTId: item.resourceTypesId,
          pTId: item.peopleTypesId,
        } as ResponseBuildingReqsDto;
      }),
      mapTileBenefits: mapTileUpgradeBenefits.map((item) => {
        return {
          id: item.id,
          na: item.name,
          fa: item.factor,
          mi: item.min,
          pr: item.price,
          ti: item.time,
        } as ResponseMapTileUpgradeBenefitsDto;
      }),
    };

    await this.cacheManager.set('allConfigs', result, this.cacheTTL);

    return result;
  }
}
