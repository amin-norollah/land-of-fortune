import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ResourceTypesService } from '../resource/resourceTypes.service';
import { JwtGuard } from '../auth/jwt.guard';
import { BuildingGiftsService } from '../buildings/buildingGifts.service';
import { PeopleTypesService } from '../people/peopleTypes.service';
import { PeopleReqsService } from '../people/peopleReqs.service';
import { BuildingTypesService } from '../buildings/buildingTypes.service';
import { BuildingReqsService } from '../buildings/buildingReqs.service';
import { userPrefixArray } from 'src/shared/types/userPrefix.type';

@ApiTags('config')
@Controller('config')
@UseGuards(JwtGuard)
@ApiBearerAuth()
export class ConfigController {
  constructor(
    private readonly resourceTypesService: ResourceTypesService,
    private readonly peopleTypesService: PeopleTypesService,
    private readonly peopleReqsService: PeopleReqsService,
    private readonly buildingTypesService: BuildingTypesService,
    private readonly buildingGiftsService: BuildingGiftsService,
    private readonly buildingReqsService: BuildingReqsService
  ) {}

  /**
   *
   */
  @ApiOperation({
    summary: 'Get All needed config at start time of front-end',
  })
  @Get()
  async getAllResources() {
    const [resourceTypes, peopleTypes, peopleReqs, buildingTypes, buildingGifts, buildingReqs] = await Promise.all([
      this.resourceTypesService.findAll(),
      this.peopleTypesService.findAll(),
      this.peopleReqsService.findAll(),
      this.buildingTypesService.findAll(),
      this.buildingGiftsService.findAll(),
      this.buildingReqsService.findAll(),
    ]);

    return {
      userPrefix: userPrefixArray,
      resourceTypes,
      peopleTypes,
      peopleReqs,
      buildingTypes,
      buildingGifts,
      buildingReqs,
    };
  }
}
