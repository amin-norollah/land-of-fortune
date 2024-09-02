import { Module } from '@nestjs/common';
import { ConfigController } from './config.controller';
import { CacheModule } from '../cache/cache.module';
import { ConfigService } from 'src/shared/services/config.service';
import { JwtService } from '@nestjs/jwt';
import { BuildingGiftsService } from '../buildings/buildingGifts.service';
import { BuildingReqsService } from '../buildings/buildingReqs.service';
import { BuildingTypesService } from '../buildings/buildingTypes.service';
import { PeopleReqsService } from '../people/peopleReqs.service';
import { PeopleTypesService } from '../people/peopleTypes.service';
import { ResourceTypesService } from '../resource/resourceTypes.service';
import { PrismaService } from 'src/shared/services/prisma.service';
import { MapTileUpgradeBenefitsService } from '../map/mapTileUpgradeBenefits.service';

@Module({
  imports: [CacheModule],
  controllers: [ConfigController],
  providers: [
    PrismaService,
    ResourceTypesService,
    PeopleTypesService,
    PeopleReqsService,
    BuildingTypesService,
    ConfigService,
    JwtService,
    BuildingGiftsService,
    BuildingReqsService,
    MapTileUpgradeBenefitsService,
  ],
})
export class ConfigModule {}
