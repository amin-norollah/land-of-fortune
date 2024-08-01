import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from 'src/shared/services/config.service';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import { PrismaService } from 'src/shared/services/prisma.service';
import { BuildingGifts } from '@prisma/client';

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
  async findAll(): Promise<BuildingGifts[]> {
    //cache section
    const cache = await this.cacheManager.get('buildingGifts');
    if (cache) return cache as BuildingGifts[];

    const buildingGifts: BuildingGifts[] = await this.prisma.buildingGifts.findMany();
    await this.cacheManager.set('buildingGifts', buildingGifts, this.cacheTTL);

    return buildingGifts;
  }
}
