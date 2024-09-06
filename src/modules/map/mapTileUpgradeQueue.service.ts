import { Inject, Injectable } from '@nestjs/common';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import { PrismaService } from 'src/shared/services/prisma.service';
import { ConfigService } from 'src/shared/services/config.service';
import { MapTileUpgradeQueue } from '@prisma/client';
import { CreateTileUpgradeDto } from './models/mapTileUpgradeQueue.model';

@Injectable()
export class MapTileUpgradeQueueService {
  cacheTTL: number = 30000;

  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private readonly configService: ConfigService
  ) {
    this.cacheTTL = +configService.get<string>('MAP_UPGRADES_CACHE_TTL');
  }

  /**
   *
   */
  async findAll(userConfigId: number): Promise<MapTileUpgradeQueue[]> {
    let queues = await this.cacheManager.get<MapTileUpgradeQueue[]>(`m-queue-${userConfigId}`);
    if (queues) {
      return queues;
    }

    queues = await this.prisma.mapTileUpgradeQueue.findMany({ where: { userConfigId } });
    await this.cacheManager.set(`m-queue-${userConfigId}`, queues, this.cacheTTL);

    return queues;
  }

  /**
   *
   */
  async create(userConfigId: number, createDto: CreateTileUpgradeDto): Promise<MapTileUpgradeQueue> {
    //remove if it is stored in the cache
    await this.cacheManager.del(`m-queue-${userConfigId}`);

    //create new upgrade queue
    const newQueue = await this.prisma.mapTileUpgradeQueue.create({
      data: createDto,
    });

    return newQueue;
  }

  /**
   *
   */
  async remove(userConfigId: number, queueId: number): Promise<void> {
    //remove if it is stored in the cache
    await this.cacheManager.del(`m-queue-${userConfigId}`);

    //remove from db
    await this.prisma.mapTileUpgradeQueue.delete({
      where: { id: queueId },
    });
  }
}
