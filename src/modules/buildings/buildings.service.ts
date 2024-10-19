import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from 'src/shared/services/prisma.service';

import { GeneralService } from 'src/shared/services/general.service';
import { BuildingTypes, BuildingUpdate } from '@prisma/client';
import { BuildingsWithUpdateRequests } from './models/building.model';
import { CustomCacheManagerService } from '../cache/cachManager.service';

@Injectable()
export class BuildingsService {
  readonly cacheTTL: number;

  constructor(
    private prisma: PrismaService,
    private readonly cacheManager: CustomCacheManagerService,
    private readonly configService: ConfigService,
    private readonly generalService: GeneralService
  ) {
    this.cacheTTL = +(configService.get<string>('BUILDING_CACHE_TTL') ?? 30000);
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
    let buildings = await this.cacheManager.get<BuildingsWithUpdateRequests[]>('bui-' + vilId);
    if (buildings) return buildings;

    buildings = await this.prisma.buildings.findMany({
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
  async createBuildings(vilId: number, buildingType: BuildingTypes[]): Promise<BuildingsWithUpdateRequests[]> {
    const dto = buildingType.map((x) => {
      const level = x.name === 'palace' ? 1 : 0;
      return {
        level: level,
        buildingTypeId: x.id,
        villageId: vilId,
      };
    });
    await this.prisma.buildings.createMany({
      data: dto,
    });

    return this.findAll(vilId);
  }

  /**
   * add update with update cache
   */
  async applyNewUpdate(vilId: number, buildingId: number, time: number): Promise<BuildingUpdate> {
    const now = new Date(Date.now());
    const update = await this.prisma.buildingUpdate.create({
      data: {
        finishAt: new Date(now.getTime() + time * 1000),
        buildingId: buildingId,
      },
    });

    //update cache
    const buildings = await this.findAll(vilId);
    const building = buildings.find((x) => x.id === update.buildingId);
    if (building) {
      building.buildingUpdate = update;
      await this.cacheManager.set(`bui-${vilId}`, buildings, this.cacheTTL);
    }

    return update;
  }

  /**
   * complete update with update cache
   */
  async completeUpdateRequest(
    vilId: number,
    buildingId: number,
    buildingUpdateId: number
  ): Promise<BuildingsWithUpdateRequests> {
    //remove building update
    await this.prisma.buildingUpdate.delete({
      where: {
        id: buildingUpdateId,
        buildingId: buildingId,
      },
    });

    //add new level
    const updatedBuilding = await this.prisma.buildings.update({
      where: { id: buildingId },
      data: { level: { increment: 1 } },
    });

    //update cache
    const buildings = await this.findAll(vilId);
    const buildingsWithoutTarget = buildings.filter((x) => x.id !== updatedBuilding.id);
    buildingsWithoutTarget.push(updatedBuilding);
    await this.cacheManager.set(`bui-${vilId}`, buildingsWithoutTarget, this.cacheTTL);

    return { ...updatedBuilding, isUpdated: true };
  }
}
