import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from 'src/shared/services/config.service';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import { PrismaService } from 'src/shared/services/prisma.service';
import { MapTileUpgradeBenefits } from './models/mapTileUpgradeTypes.model';
import { MapConquerTypes } from 'src/shared/types/mapTypes.type';

@Injectable()
export class MapTileUpgradeBenefitsService {
  cacheTTL: number = 30000;

  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private readonly configService: ConfigService
  ) {
    this.cacheTTL = +configService.get<string>('STATIC_CACHE_TTL');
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
        min: x.min,
        price: x.price,
        defense: x.defense,
      } as MapTileUpgradeBenefits;
    });
    await this.cacheManager.set('map-tub', benefits, this.cacheTTL);

    return benefits;
  }
}
