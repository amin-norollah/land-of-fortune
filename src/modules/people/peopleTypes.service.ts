import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from 'src/shared/services/config.service';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import { PrismaService } from 'src/shared/services/prisma.service';
import { PeopleTypes } from './dtos/peopleTypes';

@Injectable()
export class PeopleTypesService {
  cacheTTL: number = 30000;

  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private readonly configService: ConfigService
  ) {
    this.cacheTTL = +configService.get<string>('PEOPLE_CACHE_TTL');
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
        factor: x.factor,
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
