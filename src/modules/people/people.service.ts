import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { PrismaService } from 'src/shared/services/prisma.service';

import { People } from '@prisma/client';
import { CapturedPerson } from '../attack/models/battleReport';
import { PeopleTypesService } from './peopleTypes.service';
import { PeopleTypes } from './dtos/peopleTypes';
import { CustomCacheManagerService } from '../cache/cachManager.service';

@Injectable()
export class PeopleService {
  readonly cacheTTL: number;

  constructor(
    private prisma: PrismaService,
    private readonly cacheManager: CustomCacheManagerService,
    private readonly configService: ConfigService,
    private readonly peopleTypesService: PeopleTypesService
  ) {
    this.cacheTTL = +(configService.get<string>('PEOPLE_CACHE_TTL') ?? 30000);
  }

  /**
   *
   */
  async findOneByPeopleTypeId(vilId: number, peopleTypesId: number): Promise<People | null> {
    const people = await this.findAll(vilId);
    return people.find((x) => x.peopleTypesId === peopleTypesId) ?? null;
  }

  /**
   *
   */
  async findOneByPeopleId(vilId: number, peopleId: number): Promise<People | null> {
    const people = await this.findAll(vilId);
    return people.find((x) => x.id === peopleId) ?? null;
  }

  /**
   *
   */
  async findSettlers(vilId: number): Promise<People | null> {
    const type = await this.peopleTypesService.findOne({ peopleName: 'settler' });
    if (!type) return null;

    const people = await this.findAll(vilId);
    return people.find((x) => x.peopleTypesId === type.id) ?? null;
  }

  /**
   *
   */
  // async findAndFilter(vilId: number, peopleIds: number[]): Promise<People[]> {
  //   const people = await this.findAll(vilId);
  //   return people.filter((x) => peopleIds.includes(x.id));
  // }
  findByIdsWithoutCache(vilId: number, peopleIds: number[]): Promise<People[]> {
    return this.prisma.people.findMany({
      where: {
        villageId: vilId,
        id: { in: peopleIds },
      },
    });
  }

  /**
   *
   */
  async findAll(vilId: number): Promise<People[]> {
    //check cache first
    const cachedPeople = await this.cacheManager.get<People[]>(`peo-${vilId}`);
    if (cachedPeople) {
      //apply queued people updates to cached data
      //add new amount for each person
      const updatedPeople = await this.updateTrainedPeople(cachedPeople);

      await this.cacheManager.set(`peo-${vilId}`, updatedPeople, this.cacheTTL);
      return updatedPeople;
    }

    //fetch data from database
    const people = await this.prisma.people.findMany({ where: { villageId: vilId } });

    //add new amount for each person
    const updatedPeople = await this.updateTrainedPeople(people);

    //cache the updated data
    await this.cacheManager.set(`peo-${vilId}`, updatedPeople, this.cacheTTL);
    return updatedPeople.sort((a, b) => a.peopleTypesId - b.peopleTypesId);
  }

  /**
   * update new people amounts
   */
  private async updateTrainedPeople(people: People[]) {
    for (let i = 0; i < people.length; i++) {
      if (people[i].training > 0) {
        const trained = await this.applyQueuedPeople(people[i]);
        if (trained > 0) {
          people[i].training = Math.max(0, people[i].training - trained);
        }
      }
    }
    return people;
  }

  /**
   *
   */
  async applyQueuedPeople(person: People): Promise<number> {
    const peopleType = await this.peopleTypesService.findOne({ peopleTypeId: person.peopleTypesId });
    if (!peopleType) {
      return 0;
    }

    //calculate the value to add
    const now = Date.now();
    const elapsedSeconds = Math.floor(Math.abs(now - new Date(person.updatedAt).getTime()) / 1000);
    const valueToAdd = Math.min(Math.floor(elapsedSeconds / peopleType.time), person.training);

    //update the person's amount if there's a positive value to add
    if (valueToAdd > 0) {
      await this.prisma.people.update({
        where: { id: person.id },
        data: { training: { decrement: valueToAdd }, updatedAt: new Date(now) },
      });
    }
    return valueToAdd;
  }

  /**
   *
   */
  async createPeople(vilId: number, peopleType: PeopleTypes[], isCapital: boolean = false): Promise<People[]> {
    let _peopleTypes: PeopleTypes[] = peopleType;

    if (!isCapital) {
      const settler = await this.peopleTypesService.findOne({ peopleName: 'settler' });
      _peopleTypes = peopleType.filter((x) => x.id !== settler?.id);
    }

    const dto = _peopleTypes.map((x) => ({
      amount: 0,
      block: 0,
      training: 0,
      peopleTypesId: x.id,
      villageId: vilId,
      updatedAt: new Date(Date.now()),
    }));
    await this.prisma.people.createMany({
      data: dto,
    });

    return await this.findAll(vilId);
  }

  /**
   *
   */
  async trainPeople(vilId: number, peopleTrain: { num: number; peopleId: number }): Promise<void> {
    const person = await this.findOneByPeopleId(vilId, peopleTrain.peopleId);
    await this.prisma.people.update({
      where: { id: peopleTrain.peopleId, villageId: vilId },
      data: {
        amount: { increment: peopleTrain.num },
        training: { increment: peopleTrain.num },
        updatedAt: person?.training !== 0 ? undefined : new Date(Date.now()),
      },
    });
    await this.cacheManager.del('peo-' + vilId);
  }

  /**
   *
   */
  async completeSettlerWithCoins(vilId: number): Promise<void> {
    const person = await this.findSettlers(vilId);

    if (!person) return;

    await this.prisma.people.update({
      where: { id: person.id, villageId: vilId },
      data: {
        amount: 1,
        training: 0,
        updatedAt: new Date(Date.now()),
      },
    });
    await this.cacheManager.del('peo-' + vilId);
  }

  /*
   * used for village attacks
   * block people cause they used for attack
   */
  async blockPeople(vilId: number, peopleBlocks: { num: number; peopleId: number }[]): Promise<void> {
    const updatePromises = peopleBlocks.map(
      async ({ peopleId, num }) =>
        await this.prisma.people.update({
          where: { id: peopleId, villageId: vilId },
          data: {
            block: { increment: num },
          },
        })
    );

    await Promise.all(updatePromises);
    await this.cacheManager.del('peo-' + vilId);
  }

  /*
   * used for village attacks
   * release people after attack and apply dead ones
   */
  async releasePeople(
    vilId: number,
    peopleInvolved: People[],
    peopleBlocks: { release: number; dead: number; captives: number; peopleId: number }[]
  ): Promise<void> {
    // const allPeople = await this.findAll(vilId);
    const updatePromises = peopleBlocks
      .map((pb: { release: number; dead: number; captives: number; peopleId: number }) => {
        const target = peopleInvolved.find((p) => p.id === pb.peopleId);
        if (!target) return undefined;

        const newBlock = target.block - pb.release;
        const newAmount = target.amount - pb.dead - pb.captives;
        return this.prisma.people.update({
          where: { id: pb.peopleId, villageId: vilId },
          data: {
            block: Math.max(newBlock, 0),
            amount: Math.max(newAmount, 0),
          },
        });
      })
      .filter((x) => x !== undefined);

    await Promise.all(updatePromises);
    await this.cacheManager.del('peo-' + vilId);
  }

  /*
   * get reward of attack for attacker and
   * punishment for defenders
   */
  async updateCaptives(
    vilId: number,
    captured: {
      add: CapturedPerson[];
      sub: CapturedPerson[];
    }
  ): Promise<boolean> {
    //create a Map to store the updates
    const updatesMap = new Map<number, { id: number; amount: number }>();
    let newAmount = 0;
    //process the 'add' updates
    for (const cap of captured.add) {
      const peo = await this.findOneByPeopleTypeId(vilId, cap.peopleTypeId);
      if (!peo) return false;

      newAmount = peo.amount + cap.num;

      updatesMap.set(peo.id, {
        id: peo.id,
        amount: newAmount,
      });
    }

    //process the 'sub' updates
    for (const cap of captured.sub) {
      const peo = await this.findOneByPeopleTypeId(vilId, cap.peopleTypeId);
      if (!peo) return false;

      //if the 'id' already exists in the Map, update the 'amount'
      if (updatesMap.has(peo.id)) {
        updatesMap.get(peo.id)!.amount = Math.max(updatesMap.get(peo.id)!.amount - cap.num, 0);
      } else {
        newAmount = Math.max(peo.amount - cap.num, 0);

        updatesMap.set(peo.id, {
          id: peo.id,
          amount: newAmount,
        });
      }
    }

    //update the database in parallel
    const updates = [...updatesMap.values()];
    await Promise.all(
      updates.map(async (update) => {
        const { id, amount } = update;
        await this.prisma.people.update({
          where: { id, villageId: vilId },
          data: {
            amount: amount,
          },
        });
      })
    );

    //remove from cache
    await this.cacheManager.del('peo-' + vilId);
    return true;
  }

  /*
   * dismiss warriors to let them change to some other types of people
   */
  async dismissUnits(vilId: number, peopleId: number, num: number): Promise<boolean> {
    await Promise.all([
      this.prisma.people.update({
        where: { id: peopleId, villageId: vilId },
        data: { amount: { decrement: num } },
      }),
    ]);

    //remove from cache
    await this.cacheManager.del('peo-' + vilId);
    return true;
  }

  /**
   * Applies famine effects to eligible people in the village, reducing their population.
   * The number of people affected is capped by the available people of eligible types.
   *
   * @param {number} villageId - The ID of the village where famine is applied.
   * @param {number} count - The total number of people to be reduced due to famine.
   * @returns {Promise<number>} - The number of people successfully reduced from the population.
   *
   */
  async applyFamineToPeople(villageId: number, count: number): Promise<number> {
    //fetch people types eligible for reassignment
    const eligiblePeopleTypes = (await this.peopleTypesService.findAll()).filter((type) => type.type);
    //fetch people in the village who match the eligible types
    const villagePeople = (await this.findAll(villageId)).filter((person) =>
      eligiblePeopleTypes.some((type) => type.id === person.peopleTypesId)
    );

    let wasModified = false;
    let remainingCount = count;
    //reduce the amount of people based on famine and available numbers
    for (const person of villagePeople) {
      const availableAmount = person.amount - person.block - person.training;
      if (remainingCount > 0 && availableAmount > 0) {
        const reductionAmount = Math.min(remainingCount, availableAmount);
        remainingCount -= reductionAmount;

        await this.prisma.people.update({
          where: { id: person.id },
          data: { amount: { decrement: reductionAmount } },
        });

        wasModified = true;
      }
    }

    //clear cache if any changes were made
    if (wasModified) {
      await this.cacheManager.del(`people-${villageId}`);
    }

    //return the number of people affected by famine
    return count - remainingCount;
  }
}
