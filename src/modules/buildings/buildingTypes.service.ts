import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from 'src/shared/services/config.service';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import { PrismaService } from 'src/shared/services/prisma.service';
import { BuildingTypes } from './models/buildingTypes.mode';

@Injectable()
export class BuildingTypesService {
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
  async findOne(options: { buildingTypeId?: number; buildingName?: string }) {
    if (options.buildingTypeId) return (await this.findAll()).find((x) => x.id === options.buildingTypeId);
    else return (await this.findAll()).find((x) => x.name === options.buildingName);
  }

  /**
   *
   */
  async findAll(): Promise<BuildingTypes[]> {
    //cache section
    const cache = await this.cacheManager.get('buildingTypes');
    if (cache) return cache as BuildingTypes[];

    const buildingTypes: BuildingTypes[] = (await this.prisma.buildingTypes.findMany()).map((x) => {
      return {
        id: x.id,
        name: x.name,
        factor: x.factor,
        time: x.time,
      } as BuildingTypes;
    });
    await this.cacheManager.set('buildingTypes', buildingTypes, this.cacheTTL);

    return buildingTypes;
  }
}
