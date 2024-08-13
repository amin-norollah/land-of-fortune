import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from 'src/shared/services/config.service';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import { PrismaService } from 'src/shared/services/prisma.service';
import { ConfigFixTypes } from 'src/shared/types/configTypes.type';
import { IBuildingGifts } from './models/buildingGifts.model';

@Injectable()
export class BuildingGiftsService {
  cacheTTL: number = 30000;

  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private readonly configService: ConfigService
  ) {
    this.cacheTTL = +configService.get<string>('BUILDING_TYPES_CACHE_TTL');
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
