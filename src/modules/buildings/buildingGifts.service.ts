import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { PrismaService } from 'src/shared/services/prisma.service';
import { ConfigFixTypes } from 'src/shared/types/configTypes.type';
import { IBuildingGifts } from './models/buildingGifts.model';
import { CustomCacheManagerService } from '../cache/cachManager.service';

@Injectable()
export class BuildingGiftsService {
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
  async findAll(): Promise<IBuildingGifts[]> {
    //cache section
    const cache = await this.cacheManager.get('buildingGifts');
    if (cache) return cache as IBuildingGifts[];

    const buildingGifts: IBuildingGifts[] = (await this.prisma.buildingGifts.findMany()).map((x) => {
      return {
        id: x.id,
        value: x.value,
        type: x.type as ConfigFixTypes,
        buildingTypesId: x.buildingTypesId,
        resourceTypesId: x.resourceTypesId,
        peopleTypesId: x.peopleTypesId,
      } as IBuildingGifts;
    });
    await this.cacheManager.set('buildingGifts', buildingGifts, this.cacheTTL);

    return buildingGifts;
  }
}
