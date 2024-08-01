import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from 'src/shared/services/config.service';
import { PrismaService } from 'src/shared/services/prisma.service';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import { GeneralService } from 'src/shared/services/general.service';
import { IUserPayload } from 'src/shared/decorators/user-payload.decorator';
import { Buildings } from '@prisma/client';
import { UpdateBuildingDto } from './models/building.model';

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
   *
   */
  async setCache(user: IUserPayload, buildings: Buildings[]): Promise<void> {
    await this.cacheManager.del('bui-' + user.username);
    await this.cacheManager.set('bui-' + user.username, buildings, this.cacheTTL);
  }

  /**
   * Finds a single building based on the provided options.
   */
  async findOne(
    user: IUserPayload,
    vilId: number,
    options: {
      buildingId?: number;
      buildingTypeId?: number;
    }
  ): Promise<Buildings | undefined> {
    const { buildingId, buildingTypeId } = options;

    //get all buildings for the given village
    const { data: buildings } = await this.findAll(user, vilId);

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
  async findAll(user: IUserPayload, vilId: number): Promise<{ type: 'cache' | 'db'; data: Buildings[] }> {
    //cache section
    const cache = await this.cacheManager.get('bui-' + user.username);
    if (cache) return { type: 'cache', data: cache as Buildings[] };

    const buildings = await this.prisma.buildings.findMany({ where: { villageId: vilId } });

    return { type: 'db', data: buildings.sort((a, b) => a.buildingTypeId - b.buildingTypeId) };
  }

  /**
   *
   */
  async update(user: IUserPayload, vilId: number, buildingId: number): Promise<Buildings> {
    //remove if it is stored in the cache
    await this.cacheManager.del('bui-' + user.username);

    return this.prisma.buildings.update({ where: { id: vilId, usersId: user.id }, data: updateDto });
  }
}
