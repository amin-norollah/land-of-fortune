import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { PrismaService } from 'src/shared/services/prisma.service';
import { PeopleTypes } from './dtos/peopleTypes';
import { CustomCacheManagerService } from '../cache/cachManager.service';

@Injectable()
export class PeopleTypesService {
  readonly cacheTTL: number;

  constructor(
    private prisma: PrismaService,
    private readonly cacheManager: CustomCacheManagerService,
    private readonly configService: ConfigService
  ) {
    this.cacheTTL = +(configService.get<string>('PEOPLE_TYPES_CACHE_TTL') ?? 30000);
  }

  /**
   *
   */
  async findOne(options: { peopleTypeId?: number; peopleName?: string }): Promise<PeopleTypes | null> {
    if (options.peopleTypeId) {
      return (await this.findAll()).find((x) => x.id === options.peopleTypeId) ?? null;
    } else {
      return (await this.findAll()).find((x) => x.name === options.peopleName) ?? null;
    }
  }

  /**
   *
   */
  async findAll(): Promise<PeopleTypes[]> {
    //cache section
    const cache = await this.cacheManager.get('peopleTypes');
    if (cache) return cache as PeopleTypes[];

    const peopleTypes = (await this.prisma.peopleTypes.findMany()).map((x) => {
      return {
        id: x.id,
        name: x.name,
        type: x.type,
        attack: x.attack,
        defense: x.defense,
        speed: x.speed,
        time: x.time,
        food: x.food,
      } as PeopleTypes;
    });
    await this.cacheManager.set('peopleTypes', peopleTypes, this.cacheTTL);

    return peopleTypes;
  }
}
