import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from 'src/shared/services/prisma.service';
import { ConfigService } from 'src/shared/services/config.service';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import { MapBlocksService } from './mapBlocks.service';
@Injectable()
export class MapService {
  cacheTTL: number = 30000;

  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private readonly configService: ConfigService,
    private readonly mapBlocksService: MapBlocksService
  ) {
    this.cacheTTL = +configService.get<string>('MAP_CACHE_TTL');
  }

  async initialMap(title: string) {
    //create map
    const map = await this.prisma.maps.create({
      data: {
        title,
        createdAt: new Date(),
      },
    });

    const blocks = await this.mapBlocksService.createNewBlock({ x: 0, y: 0 });

    return blocks;
  }
}
