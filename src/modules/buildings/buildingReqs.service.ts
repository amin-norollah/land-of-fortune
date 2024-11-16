import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { PrismaService } from 'src/shared/services/prisma.service';
import { ConfigFixTypes } from 'src/shared/types/configTypes.type';
import { IBuildingReqs } from './models/buildingReqs.model';
import { CustomCacheManagerService } from '../cache/cachManager.service';

@Injectable()
export class BuildingReqsService {
  readonly cacheTTL: number;

  constructor(
    private prisma: PrismaService,
    private readonly cacheManager: CustomCacheManagerService,
    private readonly configService: ConfigService
  ) {
    this.cacheTTL = +(configService.get<string>('BUILDING_TYPES_CACHE_TTL') ?? 30000);
  }

  /**
   *
   */
  async findAll(): Promise<IBuildingReqs[]> {
    //cache section
    const cache = await this.cacheManager.get('buildingReqs');
    if (cache) return cache as IBuildingReqs[];

    const buildingReqs: IBuildingReqs[] = (await this.prisma.buildingReqs.findMany()).map(
      (x) =>
        ({
          id: x.id,
          value: x.value,
          type: x.type as ConfigFixTypes,
          buildingTypesId: x.buildingTypesId,
          resourceTypesId: x.resourceTypesId,
          peopleTypesId: x.peopleTypesId,
        }) as IBuildingReqs
    );
    await this.cacheManager.set('buildingReqs', buildingReqs, this.cacheTTL);

    return buildingReqs;
  }

  /**
   *
   */
  async findOne(buildingTypeId: number): Promise<IBuildingReqs[]> {
    return (await this.findAll()).filter((x) => x.buildingTypesId === buildingTypeId);
  }
}
