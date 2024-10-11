import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { PrismaService } from 'src/shared/services/prisma.service';
import { MapTileUpgradeBenefits } from './models/mapTileUpgradeBenefits.model';
import { MapConquerTypes } from 'src/shared/types/mapTypes.type';
import { CustomCacheManagerService } from '../cache/cachManager.service';

@Injectable()
export class MapTileUpgradeBenefitsService {
  readonly cacheTTL: number;

  constructor(
    private prisma: PrismaService,
    private readonly cacheManager: CustomCacheManagerService,
    private readonly configService: ConfigService
  ) {
    this.cacheTTL = +(configService.get<string>('STATIC_CACHE_TTL') ?? 30000);
  }

  /**
   *
   */
  async findOne(options: { benefitName?: string; benefitId?: number }) {
    if (options.benefitId) return (await this.findAll()).find((x) => x.id === options.benefitId);
    else return (await this.findAll()).find((x) => x.name === options.benefitName);
  }

  /**
   *
   */
  async findAll(): Promise<MapTileUpgradeBenefits[]> {
    //cache section
    let benefits = await this.cacheManager.get<MapTileUpgradeBenefits[]>('map-tub');
    if (benefits) return benefits;

    benefits = (await this.prisma.mapTileUpgradeBenefits.findMany()).map((x) => {
      return {
        id: x.id,
        name: x.name as MapConquerTypes,
        time: x.time,
        factor: x.factor,
        price: x.price,
        defense: x.defense,
      } as MapTileUpgradeBenefits;
    });
    await this.cacheManager.set('map-tub', benefits, this.cacheTTL);

    return benefits;
  }
}
