import { Module } from '@nestjs/common';

import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { BuildingGiftsService } from '../buildings/buildingGifts.service';
import { BuildingReqsService } from '../buildings/buildingReqs.service';
import { BuildingTypesService } from '../buildings/buildingTypes.service';
import { PeopleReqsService } from '../people/peopleReqs.service';
import { PeopleTypesService } from '../people/peopleTypes.service';
import { ResourceTypesService } from '../resource/resourceTypes.service';
import { PrismaService } from 'src/shared/services/prisma.service';
import { MapTileUpgradeBenefitsService } from '../map/mapTileUpgradeBenefits.service';
import { ConfigurationController } from './configuration.controller';

@Module({
  controllers: [ConfigurationController],
  providers: [
    PrismaService,
    ConfigService,
    ResourceTypesService,
    PeopleTypesService,
    PeopleReqsService,
    BuildingTypesService,
    JwtService,
    BuildingGiftsService,
    BuildingReqsService,
    MapTileUpgradeBenefitsService,
  ],
})
export class ConfigurationModule {}
