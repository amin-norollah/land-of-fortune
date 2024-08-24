import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from 'src/shared/services/config.service';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import { PrismaService } from 'src/shared/services/prisma.service';
import { IUserPayload } from 'src/shared/decorators/user-payload.decorator';
import { Villages } from '@prisma/client';
import { CreateVillageDto, VillageWithPeople } from './dtos/village.dto';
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
    await this.cacheManager.del(`vil-${user.username}`);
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
  async findCapital(user: IUserPayload): Promise<Villages | undefined> {
    const village = (await this.findAll(user)).find((x) => x.capital);

    return village;
  }

  /**
   *
   */
  async findAll(user: IUserPayload): Promise<Villages[]> {
    //cache section
    let villages = await this.cacheManager.get<Villages[]>(`vil-${user.username}`);
    if (villages) return villages;

    //find all villages
    villages = await this.prisma.villages.findMany({
      where: {
        usersId: user.id,
      },
    });

    await this.cacheManager.set(`vil-${user.username}`, villages, this.cacheTTL);
    return villages;
  }

  /**
   * used in battle report. to prevent fetch unnecessary data to cache
   */
  async findWithoutCache(vilId: number) {
    return this.prisma.villages.findUnique({
      where: { id: vilId },
    });
  }

  /**
   *
   */
  async findWithoutCacheWithPeople(vilId: number): Promise<VillageWithPeople> {
    return this.prisma.villages.findUnique({
      where: { id: vilId },
      include: {
        people: true,
      },
    });
  }

  /**
   *
   */
  async create(user: IUserPayload, createDto: CreateVillageDto): Promise<Villages> {
    await this.cacheManager.del(`vil-${user.username}`);
    return this.prisma.villages.create({ data: createDto });
  }

  /**
   *
   */
  async updateTitle(user: IUserPayload, vilId: number, title: string): Promise<Villages> {
    const update = await this.prisma.villages.update({ where: { id: vilId, usersId: user.id }, data: { title } });

    //update cache
    const villages = await this.findAll(user);
    const village = villages.find((x) => x.id === update.id);
    if (village) {
      village.title = update.title;
      await this.cacheManager.set(`vil-${user.username}`, villages, this.cacheTTL);
    }

    return update;
  }

  /**
   * TODO: attack should update villages defense
   */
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
      peopleRate?: number;
      maxPeople?: number;
    }
  ): Promise<Villages> {
    //update the village with the provided updates
    const update = await this.prisma.villages.update({
      where: { id: vilId, usersId: user.id },
      data: {
        level: updates.level ? { increment: updates.level } : undefined,
        defense: updates.defense ? { increment: updates.defense } : undefined,
        traps: updates.traps ? { increment: updates.traps } : undefined,
        peopleRate: updates.peopleRate ? { increment: updates.peopleRate } : undefined,
        maxPeople: updates.maxPeople ? { increment: updates.maxPeople } : undefined,
      },
    });

    //update cache
    const villages = await this.findAll(user);
    const villagesWithoutTarget = villages.filter((x) => x.id !== update.id);
    villagesWithoutTarget.push(update);
    await this.cacheManager.set(`vil-${user.username}`, villagesWithoutTarget, this.cacheTTL);

    return update;
  }
}
