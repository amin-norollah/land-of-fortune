import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from 'src/shared/services/config.service';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import { PrismaService } from 'src/shared/services/prisma.service';
import { IUserPayload } from 'src/shared/decorators/user-payload.decorator';
import { Villages } from '@prisma/client';
import { CreateVillageDto, UpdateVillageDto } from './dtos/village.dto';
import { PeopleService } from '../people/people.service';

@Injectable()
export class VillageService {
  cacheTTL: number = 30000;

  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private readonly configService: ConfigService,
    private readonly peopleService: PeopleService
  ) {
    this.cacheTTL = +configService.get<string>('VILLAGE_CACHE_TTL');
  }

  /**
   * TODO: map service or building service can call it
   */
  async removeUserVillageFromCache(user: IUserPayload) {
    await this.cacheManager.del('vil-' + user.username);
  }

  /**
   *
   */
  async findOne(user: IUserPayload, vilId: number): Promise<Villages | undefined> {
    const village = (await this.findAll(user)).find((x) => x.id === vilId);

    return village;
  }

  /**
   *
   */
  async findAll(user: IUserPayload): Promise<Villages[]> {
    //cache section
    const cache = await this.cacheManager.get('vil-' + user.username);
    if (cache) return cache as Villages[];

    //find all villages
    const village = await this.prisma.villages.findMany({
      where: {
        usersId: user.id,
      },
    });

    await this.cacheManager.set('vil-' + user.username, village, this.cacheTTL);
    return village;
  }

  /**
   *
   */
  async findWithoutCache(vilId: number) {
    return this.prisma.villages.findUnique({
      where: { id: vilId },
    });
  }

  /**
   *
   */
  async findWithoutCacheWithPeople(vilId: number) {
    return this.prisma.villages.findUnique({
      where: { id: vilId },
      include: {
        people: true,
      },
    });
  }

  /**
   * TODO: map should create new village
   * TODO: user should create first village of user
   */
  async create(user: IUserPayload, createDto: CreateVillageDto): Promise<Villages> {
    await this.cacheManager.del('vil-' + user.username);
    return this.prisma.villages.create({ data: createDto });
  }

  /**
   * TODO: buildings' upgrade should update villages level
   * attack should update villages defense
   */
  async update(user: IUserPayload, vilId: number, updateDto: UpdateVillageDto): Promise<Villages> {
    //remove if it is stored in the cache
    await this.cacheManager.del('vil-' + user.username);

    return this.prisma.villages.update({ where: { id: vilId, usersId: user.id }, data: updateDto });
  }
}
