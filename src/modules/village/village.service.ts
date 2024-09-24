import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from 'src/shared/services/config.service';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import { PrismaService } from 'src/shared/services/prisma.service';
import { Villages } from '@prisma/client';
import { CreateVillageDto, VillageWithPeople } from './dtos/village.dto';

@Injectable()
export class VillageService {
  cacheTTL: number = 30000;

  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private readonly configService: ConfigService
  ) {
    this.cacheTTL = +configService.get<string>('VILLAGE_CACHE_TTL');
  }

  /**
   * TODO: map service or building service can call it
   */
  async removeUserVillageFromCache(usersConfigId: number) {
    await this.cacheManager.del(`vil-${usersConfigId}`);
  }

  /**
   *
   */
  async findOne(usersConfigId: number, vilId: number): Promise<Villages | undefined> {
    const village = (await this.findAll(usersConfigId)).find((x) => x.id === vilId);

    return village;
  }

  /**
   *
   */
  async findCapital(usersConfigId: number): Promise<Villages | undefined> {
    const village = (await this.findAll(usersConfigId)).find((x) => x.capital);

    return village;
  }

  /**
   *
   */
  async findAll(usersConfigId: number): Promise<Villages[]> {
    //cache section
    let villages = await this.cacheManager.get<Villages[]>(`vil-${usersConfigId}`);
    if (villages) return villages;

    //find all villages
    villages = await this.prisma.villages.findMany({
      where: {
        usersConfigId: usersConfigId,
      },
    });

    await this.cacheManager.set(`vil-${usersConfigId}`, villages, this.cacheTTL);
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
  async findAllWithoutCacheWithPeople(usersConfigId: number): Promise<VillageWithPeople[]> {
    return this.prisma.villages.findMany({
      where: { usersConfigId: usersConfigId },
      include: {
        people: true,
      },
    });
  }

  /**
   *
   */
  async create(usersConfigId: number, createDto: CreateVillageDto): Promise<Villages> {
    await this.cacheManager.del(`vil-${usersConfigId}`);
    return this.prisma.villages.create({ data: createDto });
  }

  /**
   * Only remove village when it is not completely created
   */
  async remove(usersConfigId: number, vilId: number): Promise<Villages> {
    await this.cacheManager.del(`vil-${usersConfigId}`);
    return this.prisma.villages.delete({ where: { id: vilId, usersConfigId: usersConfigId } });
  }

  /**
   *
   */
  async updateTitle(usersConfigId: number, vilId: number, title: string): Promise<Villages> {
    const update = await this.prisma.villages.update({ where: { id: vilId, usersConfigId }, data: { title } });

    //update cache
    const villages = await this.findAll(usersConfigId);
    const village = villages.find((x) => x.id === update.id);
    if (village) {
      village.title = update.title;
      await this.cacheManager.set(`vil-${usersConfigId}`, villages, this.cacheTTL);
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
    usersConfigId: number,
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
      where: { id: vilId, usersConfigId },
      data: {
        level: updates.level ? { increment: updates.level } : undefined,
        defense: updates.defense ? { increment: updates.defense } : undefined,
        traps: updates.traps ? { increment: updates.traps } : undefined,
        peopleRate: updates.peopleRate ? { increment: updates.peopleRate } : undefined,
        maxPeople: updates.maxPeople ? { increment: updates.maxPeople } : undefined,
      },
    });

    //update cache
    const villages = await this.findAll(usersConfigId);
    const villagesWithoutTarget = villages.filter((x) => x.id !== update.id);
    villagesWithoutTarget.push(update);
    await this.cacheManager.set(`vil-${usersConfigId}`, villagesWithoutTarget, this.cacheTTL);

    return update;
  }
}
