import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from 'src/shared/services/config.service';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import { PrismaService } from 'src/shared/services/prisma.service';
import { BuildingReqs } from '@prisma/client';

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
  async findAll(): Promise<BuildingReqs[]> {
    //cache section
    const cache = await this.cacheManager.get('buildingReqs');
    if (cache) return cache as BuildingReqs[];

    const buildingReqs: BuildingReqs[] = await this.prisma.buildingReqs.findMany();
    await this.cacheManager.set('buildingReqs', buildingReqs, this.cacheTTL);

    return buildingReqs;
  }
}
