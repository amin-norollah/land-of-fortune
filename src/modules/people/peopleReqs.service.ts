import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { PrismaService } from 'src/shared/services/prisma.service';
import { PeopleReqs } from '@prisma/client';
import { CustomCacheManagerService } from '../cache/cachManager.service';

@Injectable()
export class PeopleReqsService {
  cacheTTL: number = 30000;

  constructor(
    private prisma: PrismaService,
    private readonly cacheManager: CustomCacheManagerService,
    private readonly configService: ConfigService
  ) {
    this.cacheTTL = +configService.get<string>('PEOPLE_TYPES_CACHE_TTL');
  }

  /**
   *
   */
  async findAllByPeopleType(peopleTypeId: number) {
    return (await this.findAll()).filter((x) => x.peopleTypesId === peopleTypeId);
  }

  /**
   *
   */
  async findAll(): Promise<PeopleReqs[]> {
    //cache section
    const cache = await this.cacheManager.get('peopleReqs');
    if (cache) return cache as PeopleReqs[];

    const peopleTypes: PeopleReqs[] = await this.prisma.peopleReqs.findMany();
    await this.cacheManager.set('peopleReqs', peopleTypes, this.cacheTTL);

    return peopleTypes;
  }
}
