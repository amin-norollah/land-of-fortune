import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from 'src/shared/services/config.service';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import { PrismaService } from 'src/shared/services/prisma.service';
import { ConfigFixTypes } from 'src/shared/types/configTypes.type';
import { IBuildingReqs } from './models/buildingReqs.model';

@Injectable()
export class BuildingReqsService {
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
  async findAll(): Promise<IBuildingReqs[]> {
    //cache section
    const cache = await this.cacheManager.get('buildingReqs');
    if (cache) return cache as IBuildingReqs[];

    const buildingReqs: IBuildingReqs[] = (await this.prisma.buildingReqs.findMany()).map((x) => {
      return {
        id: x.id,
        value: x.value,
        type: x.type as ConfigFixTypes,
        buildingTypesId: x.buildingTypesId,
        resourceTypesId: x.resourceTypesId,
        peopleTypesId: x.peopleTypesId,
      } as IBuildingReqs;
    });
    await this.cacheManager.set('buildingReqs', buildingReqs, this.cacheTTL);

    return buildingReqs;
  }
}
