import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from 'src/shared/services/prisma.service';

import { ResourceTypes } from './dtos/resourceTypes.model';
import { CustomCacheManagerService } from '../cache/cachManager.service';

@Injectable()
export class ResourceTypesService {
  readonly cacheTTL: number = 30000;

  constructor(
    private prisma: PrismaService,
    private readonly cacheManager: CustomCacheManagerService,
    private readonly configService: ConfigService
  ) {
    this.cacheTTL = +(configService.get<string>('RESOURCE_TYPES_CACHE_TTL') ?? 30000);
  }

  /**
   *
   */
  async findOne(options: { resourceTypeId?: number; resourceName?: string }): Promise<ResourceTypes | undefined> {
    if (options.resourceTypeId) return (await this.findAll()).find((x) => x.id === options.resourceTypeId);
    else return (await this.findAll()).find((x) => x.name === options.resourceName);
  }

  /**
   *
   */
  async findAll(): Promise<ResourceTypes[]> {
    //cache section
    const cache = await this.cacheManager.get('resourceTypes');
    if (cache) return cache as ResourceTypes[];

    const resourceTypes = (await this.prisma.resourceTypes.findMany()).map((x) => {
      return {
        id: x.id,
        name: x.name,
      } as ResourceTypes;
    });
    await this.cacheManager.set('resourceTypes', resourceTypes, this.cacheTTL);

    return resourceTypes;
  }
}
