import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from 'src/shared/services/config.service';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import { PrismaService } from 'src/shared/services/prisma.service';
import { IUserPayload } from 'src/shared/decorators/user-payload.decorator';
import { Villages } from '@prisma/client';
import { CreateVillageDto } from './dtos/village.dto';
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
    const villages = await this.prisma.villages.findMany({
      where: {
        usersId: user.id,
      },
    });

    await this.cacheManager.set('vil-' + user.username, villages, this.cacheTTL);
    return villages;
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
   * TODO: attack should update villages defense
   */
  async updateTitle(user: IUserPayload, vilId: number, title: string): Promise<Villages> {
    //remove if it is stored in the cache
    await this.cacheManager.del('vil-' + user.username);

    return this.prisma.villages.update({ where: { id: vilId, usersId: user.id }, data: { title } });
  }

  /**
   * Updates the level of a village for a given user.
   * @param user - The user payload.
   * @param vilId - The ID of the village to update.
   * @returns The updated village.
   */
  async updateOne(
    user: IUserPayload,
    vilId: number,
    updates: {
      level?: number;
      defense?: number;
      traps?: number;
      maxPeople?: number;
    }
  ): Promise<Villages> {
    // Remove the village from the cache
    await this.cacheManager.del('vil-' + user.username);

    // Update the village with the provided updates
    return this.prisma.villages.update({
      where: { id: vilId, usersId: user.id },
      data: {
        level: updates.level ? { increment: updates.level } : undefined,
        defense: updates.defense ? { increment: updates.defense } : undefined,
        traps: updates.traps ? { increment: updates.traps } : undefined,
        maxPeople: updates.maxPeople ? { increment: updates.maxPeople } : undefined,
      },
    });
  }
}
