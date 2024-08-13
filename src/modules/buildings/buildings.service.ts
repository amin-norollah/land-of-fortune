import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from 'src/shared/services/config.service';
import { PrismaService } from 'src/shared/services/prisma.service';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import { GeneralService } from 'src/shared/services/general.service';
import { BuildingUpdate } from '@prisma/client';
import { BuildingsWithUpdateRequests } from './models/building.model';

@Injectable()
export class BuildingsService {
  cacheTTL: number = 30000;

  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private readonly configService: ConfigService,
    private readonly generalService: GeneralService
  ) {
    this.cacheTTL = +configService.get<string>('BUILDING_CACHE_TTL');
  }

  /**
   * Finds a single building based on the provided options.
   */
  async findOne(
    vilId: number,
    options: {
      buildingId?: number;
      buildingTypeId?: number;
    }
  ): Promise<BuildingsWithUpdateRequests | undefined> {
    const { buildingId, buildingTypeId } = options;

    //get all buildings for the given village
    const buildings = await this.findAll(vilId);

    //find the first building that matches the provided options
    return buildings.find((building) => {
      if (buildingId !== undefined) {
        return building.id === buildingId;
      }
      if (buildingTypeId !== undefined) {
        return building.buildingTypeId === buildingTypeId;
      }
      return false;
    });
  }

  /**
   *
   */
  async findAll(vilId: number): Promise<BuildingsWithUpdateRequests[]> {
    //cache section
    const cache = await this.cacheManager.get('bui-' + vilId);
    if (cache) return cache as BuildingsWithUpdateRequests[];

    let buildings = await this.prisma.buildings.findMany({
      where: { villageId: vilId },
      include: {
        buildingUpdate: true,
      },
    });

    buildings = buildings.sort((a, b) => a.buildingTypeId - b.buildingTypeId);

    await this.cacheManager.set('bui-' + vilId, buildings, this.cacheTTL);
    return buildings;
  }

  /**
   *
   */
  async applyNewUpdate(vilId: number, buildingId: number, time: number): Promise<BuildingUpdate> {
    //remove if it is stored in the cache
    const now = new Date();
    await this.cacheManager.del('bui-' + vilId);
    return this.prisma.buildingUpdate.create({
      data: {
        finishAt: new Date(now.getTime() + time * 1000),
        buildingId: buildingId,
      },
    });
  }

  /**
   *
   */
  async completeUpdateRequest(vilId: number, buildingId: number, buildingUpdateId: number): Promise<void> {
    //remove building update
    await this.prisma.buildingUpdate.delete({
      where: {
        id: buildingUpdateId,
        buildingId: buildingId,
      },
    });

    //add new level
    await this.prisma.buildings.update({ where: { id: buildingId }, data: { level: { increment: 1 } } });

    //clear cache
    await this.cacheManager.del('bui-' + vilId);
  }
}
