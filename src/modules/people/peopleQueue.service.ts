import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { PrismaService } from 'src/shared/services/prisma.service';

import { PeopleQueue } from '@prisma/client';
import { PeopleTypesService } from './peopleTypes.service';
import { CustomCacheManagerService } from '../cache/cachManager.service';

@Injectable()
export class PeopleQueueService {
  readonly cacheTTL: number;

  constructor(
    private prisma: PrismaService,
    private readonly cacheManager: CustomCacheManagerService,
    private readonly configService: ConfigService,
    private readonly peopleTypesService: PeopleTypesService
  ) {
    this.cacheTTL = +(configService.get<string>('PEOPLE_QUEUE_CACHE_TTL') ?? 30000);
  }

  /**
   *
   */
  async findAll(vilId: number): Promise<PeopleQueue[]> {
    const valid = await this.cacheManager.get<PeopleQueue[]>(`peo-q-${vilId}`);
    if (valid) return valid;

    const queues = await this.prisma.peopleQueue.findMany({ where: { villageId: vilId } });
    await this.cacheManager.set(`peo-q-${vilId}`, queues, this.cacheTTL);
    return queues;
  }

  /**
   *
   */
  async findOne(vilId: number, peopleTypeId: number): Promise<PeopleQueue | null> {
    const cachedQueues = await this.cacheManager.get<PeopleQueue[]>(`peo-q-${vilId}`);

    //safely handle potential null value in cachedQueues
    if (cachedQueues) {
      const queue = cachedQueues.find((x) => x.peopleTypesId === peopleTypeId);
      if (queue) return queue;
    }

    //get people queue from the database (or another source) and cache it
    const allQueues = await this.findAll(vilId);
    return allQueues.find((x) => x.peopleTypesId === peopleTypeId) ?? null;
  }

  /**
   *
   */
  async createRequest(vilId: number, peopleId: number, peopleTypeId: number, num: number): Promise<PeopleQueue> {
    let allQueues = await this.findAll(vilId);
    const existingQueue = allQueues.find((x) => x.peopleTypesId === peopleTypeId);

    let peopleQueue: PeopleQueue;
    if (existingQueue) {
      peopleQueue = await this.prisma.peopleQueue.update({
        where: { id: existingQueue.id },
        data: { num: { increment: num } },
      });

      //renew people queue in the cache
      allQueues = allQueues.filter((x) => x.peopleId !== peopleId);
      allQueues.push(peopleQueue);
      await this.cacheManager.set(`peo-q-${vilId}`, allQueues, this.cacheTTL);
    } else {
      peopleQueue = await this.prisma.peopleQueue.create({
        data: { num, peopleTypesId: peopleTypeId, peopleId, villageId: vilId },
      });

      //renew people queue in the cache
      allQueues.push(peopleQueue);
      await this.cacheManager.set(`peo-q-${vilId}`, allQueues, this.cacheTTL);
    }
    return peopleQueue;
  }

  /**
   *
   */
  async applyQueuedPeople(
    vilId: number,
    personId: number,
    workerId: number,
    allQueues: PeopleQueue[]
  ): Promise<number> {
    //get people queue for peopleId
    const targetQueue = allQueues.find((x) => x.peopleId === personId);

    //guard
    //return if there is no people queue for this people id
    if (!targetQueue) {
      return 0;
    }

    const peopleType = await this.peopleTypesService.findOne({ peopleTypeId: targetQueue.peopleTypesId });
    if (!peopleType) {
      return 0;
    }

    //calculate the value to add
    const elapsedSeconds = Math.floor(Math.abs(Date.now() - new Date(targetQueue.createdAt).getTime()) / 1000);
    const valueToAdd = Math.min(Math.floor(elapsedSeconds / peopleType.time), targetQueue.num);
    const newQueueNum = targetQueue.num - valueToAdd;

    //update the person's amount if there's a positive value to add
    if (valueToAdd > 0) {
      await this.prisma.people.update({
        where: { id: personId },
        data: { amount: { increment: valueToAdd }, updatedAt: new Date(Date.now()) },
      });
      await this.prisma.people.update({
        where: { id: workerId },
        data: { amount: { decrement: valueToAdd }, updatedAt: new Date(Date.now()) },
      });
    }

    if (newQueueNum <= 0) {
      await this.prisma.peopleQueue.delete({ where: { id: targetQueue.id } });

      //remove queue from cache
      allQueues = allQueues.filter((x) => x.peopleId !== personId);
      await this.cacheManager.set(`peo-q-${vilId}`, allQueues, this.cacheTTL);
    } else if (newQueueNum !== targetQueue.num) {
      const newQueue = await this.prisma.peopleQueue.update({
        where: { id: targetQueue.id },
        data: { num: newQueueNum },
      });

      //renew people queue in the cache
      allQueues = allQueues.filter((x) => x.peopleId !== personId);
      allQueues.push(newQueue);
      await this.cacheManager.set(`peo-q-${vilId}`, allQueues, this.cacheTTL);
    }

    return valueToAdd;
  }
}
