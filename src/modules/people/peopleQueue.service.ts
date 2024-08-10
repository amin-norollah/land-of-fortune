import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from 'src/shared/services/config.service';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import { PrismaService } from 'src/shared/services/prisma.service';

import { PeopleQueue } from '@prisma/client';
import { PeopleTypesService } from './peopleTypes.service';

@Injectable()
export class PeopleQueueService {
  cacheTTL: number = 30000;

  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private readonly configService: ConfigService,
    private readonly peopleTypesService: PeopleTypesService
  ) {
    this.cacheTTL = +configService.get<string>('PEOPLE_QUEUE_CACHE_TTL');
  }

  /**
   *
   */
  async findByPeopleId(vilId: number, peopleId: number): Promise<PeopleQueue> {
    return (await this.findAll(vilId)).find((x) => x.peopleId === peopleId);
  }

  /**
   *
   */
  async findAll(vilId: number): Promise<PeopleQueue[]> {
    //cache section
    const cache = await this.cacheManager.get<PeopleQueue[]>('peo-q-' + vilId);
    if (cache) return cache;

    //get people queue and cache it
    const queue = await this.prisma.peopleQueue.findMany({ where: { villageId: vilId } });
    await this.cacheManager.set('peo-q-' + vilId, queue, this.cacheTTL);
    return queue;
  }

  /**
   *
   */
  async createRequest(vilId: number, peopleId: number, peopleTypeId: number, num: number): Promise<void> {
    const peopleType = await this.peopleTypesService.findOne({ peopleTypeId });
    const secondsToAdd = num * peopleType.time;

    const existingQueue = await this.findByPeopleId(vilId, peopleId);

    let endAt: Date;
    let peopleQueue: PeopleQueue;

    if (existingQueue) {
      endAt = new Date(new Date(existingQueue.endAt).getTime() + secondsToAdd * 1000);

      peopleQueue = await this.prisma.peopleQueue.update({
        where: { id: existingQueue.id },
        data: { endAt },
      });
    } else {
      const now = new Date();
      endAt = new Date(now.getTime() + secondsToAdd * 1000);

      peopleQueue = await this.prisma.peopleQueue.create({
        data: { endAt, updatedAt: now, peopleTypesId: peopleTypeId, peopleId, villageId: vilId },
      });
    }

    //renew people queue in the cache
    await this.cacheManager.del('peo-q-' + vilId);
    await this.cacheManager.set('peo-q-' + vilId, peopleQueue, this.cacheTTL);
  }

  /**
   *
   */
  async applyQueuedPeople(vilId: number, peopleId: number): Promise<number> {
    //get people queue from cache
    let peopleQueue = await this.cacheManager.get<PeopleQueue>(`peo-q-${vilId}`);

    //if not found in cache, fetch from database
    if (!peopleQueue) {
      peopleQueue = await this.findByPeopleId(vilId, peopleId);
      await this.cacheManager.set(`peo-q-${vilId}`, peopleQueue || null, this.cacheTTL);

      //if no queue found, return 0
      if (!peopleQueue) {
        return 0;
      }
    }

    const peopleType = await this.peopleTypesService.findOne({ peopleTypeId: peopleQueue.peopleTypesId });
    const now = new Date();

    //calculate the elapsed seconds and the value to add
    const maxSeconds = Math.floor(
      Math.abs(new Date(peopleQueue.endAt).getTime() - new Date(peopleQueue.updatedAt).getTime()) / 1000
    );
    const elapsedSeconds = Math.floor(Math.abs(now.getTime() - new Date(peopleQueue.updatedAt).getTime()) / 1000);
    const valueToAdd = Math.floor(Math.min(elapsedSeconds, maxSeconds) / peopleType.time);

    //update the person's amount if there's a positive value to add
    if (valueToAdd > 0) {
      await this.prisma.people.update({
        where: { id: peopleId },
        data: { amount: { increment: valueToAdd }, updatedAt: new Date() },
      });

      //renew the people queue in the cache
      await this.cacheManager.del(`peo-q-${vilId}`);
      await this.cacheManager.set(`peo-q-${vilId}`, peopleQueue, this.cacheTTL);
    }

    //if the maximum time has elapsed, delete the queue and update the cache
    if (elapsedSeconds >= maxSeconds) {
      await this.prisma.peopleQueue.delete({ where: { id: peopleQueue.id } });
      await this.cacheManager.del(`peo-q-${vilId}`);
      await this.cacheManager.set(`peo-q-${vilId}`, null, this.cacheTTL);
    }

    return valueToAdd;
  }
}
