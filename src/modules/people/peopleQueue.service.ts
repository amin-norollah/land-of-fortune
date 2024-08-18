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
  async findOne(vilId: number, peopleTypeId: number): Promise<PeopleQueue> {
    //cache section
    const queue = (await this.cacheManager.get<PeopleQueue[]>(`peo-q-${vilId}`)).find(
      (x) => x.peopleTypesId === peopleTypeId
    );
    if (queue) return queue;

    //get people queue and cache it
    return (await this.findAll(vilId)).find((x) => x.peopleTypesId === peopleTypeId);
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

    //calculate the value to add
    const elapsedSeconds = Math.floor(Math.abs(Date.now() - new Date(targetQueue.createdAt).getTime()) / 1000);
    const valueToAdd = Math.min(Math.floor(elapsedSeconds / peopleType.time), targetQueue.num);
    const newQueueNum = targetQueue.num - valueToAdd;

    //update the person's amount if there's a positive value to add
    if (valueToAdd > 0) {
      await this.prisma.people.update({
        where: { id: personId },
        data: { amount: { increment: valueToAdd }, updatedAt: new Date() },
      });
      await this.prisma.people.update({
        where: { id: workerId },
        data: { amount: { decrement: valueToAdd }, updatedAt: new Date() },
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
