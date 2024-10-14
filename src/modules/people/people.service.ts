import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { PrismaService } from 'src/shared/services/prisma.service';

import { People, PeopleQueue } from '@prisma/client';
import { CapturedPerson } from '../attack/models/battleReport';
import { PeopleTypesService } from './peopleTypes.service';
import { GeneralService } from 'src/shared/services/general.service';
import { PeopleQueueService } from './peopleQueue.service';
import { PeopleTypes } from './dtos/peopleTypes';
import { CustomCacheManagerService } from '../cache/cachManager.service';

@Injectable()
export class PeopleService {
  readonly cacheTTL: number;

  constructor(
    private prisma: PrismaService,
    private readonly cacheManager: CustomCacheManagerService,
    private readonly configService: ConfigService,
    private readonly peopleTypesService: PeopleTypesService,
    private readonly generalService: GeneralService,
    private readonly peopleQueueService: PeopleQueueService
  ) {
    this.cacheTTL = +(configService.get<string>('PEOPLE_CACHE_TTL') ?? 30000);
  }

  /**
   *
   */
  async findOneByPeopleTypeId(vilId: number, peopleTypesId: number): Promise<People | null> {
    const people = await this.findAll(vilId);
    return people.data.find((x) => x.peopleTypesId === peopleTypesId) ?? null;
  }

  /**
   *
   */
  async findOneByPeopleId(vilId: number, peopleId: number): Promise<People | null> {
    const people = await this.findAll(vilId);
    return people.data.find((x) => x.id === peopleId) ?? null;
  }

  /**
   *
   */
  async findUnemployed(vilId: number): Promise<People | null> {
    const type = await this.peopleTypesService.findOne({ peopleName: 'unemployed' });
    if (!type) return null;

    const people = await this.findAll(vilId);
    return people.data.find((x) => x.peopleTypesId === type.id) ?? null;
  }

  /**
   *
   */
  async findSettlers(vilId: number): Promise<People | null> {
    const type = await this.peopleTypesService.findOne({ peopleName: 'settler' });
    if (!type) return null;

    const people = await this.findAll(vilId);
    return people.data.find((x) => x.peopleTypesId === type.id) ?? null;
  }

  /**
   *
   */
  async findAndFilter(vilId: number, peopleIds: number[]): Promise<People[]> {
    const people = await this.findAll(vilId);
    return people.data.filter((x) => peopleIds.includes(x.id));
  }

  /**
   *
   */
  async findAll(vilId: number): Promise<{ type: 'cache' | 'db' | 'error'; data: People[] }> {
    //worker type
    const workerType = await this.peopleTypesService.findOne({ peopleName: 'worker' });
    if (!workerType) return { type: 'error', data: [] };

    //fetch all people queue related to this village
    const peopleQueue = await this.peopleQueueService.findAll(vilId);

    //check cache first
    const cachedPeople = await this.cacheManager.get<People[]>(`peo-${vilId}`);
    if (cachedPeople) {
      //apply queued people updates to cached data
      //add new amount for each person
      const updatedPeople = await this.updatePeopleWithNewAmounts(vilId, cachedPeople, peopleQueue, workerType);

      await this.cacheManager.set(`peo-${vilId}`, updatedPeople, this.cacheTTL);
      return { type: 'cache', data: updatedPeople };
    }

    //fetch data from database
    const people = await this.prisma.people.findMany({ where: { villageId: vilId } });

    //add new amount for each person
    const updatedPeople = await this.updatePeopleWithNewAmounts(vilId, people, peopleQueue, workerType);

    //cache the updated data
    await this.cacheManager.set(`peo-${vilId}`, updatedPeople, this.cacheTTL);
    return { type: 'db', data: updatedPeople.sort((a, b) => a.peopleTypesId - b.peopleTypesId) };
  }

  /**
   * update new people amounts
   */
  private async updatePeopleWithNewAmounts(
    vilId: number,
    people: People[],
    queue: PeopleQueue[],
    workerType: PeopleTypes
  ) {
    //add new amount for each person
    const workerIndex = people.findIndex((x) => x.peopleTypesId === workerType.id);
    if (workerIndex === -1) return people;

    for (let i = 0; i < people.length; i++) {
      if (i !== workerIndex) {
        const addAmount = await this.peopleQueueService.applyQueuedPeople(
          vilId,
          people[i].id,
          people[workerIndex].id,
          queue
        );
        if (addAmount > 0) {
          people[i].amount += addAmount;
          people[workerIndex].amount -= addAmount;
        }
      }
    }
    return people;
  }

  /**
   * find all people and update unemployed and update cache
   */
  async findAllAndUpdate(vilId: number, rate: number, max: number) {
    const people = await this.findAll(vilId);

    //update unemployed
    const updatedUnemployed = await this.updateUnemployed(vilId, rate, max, people.data);

    //update cache
    if (updatedUnemployed) {
      const index = people.data.findIndex((x) => x.id === updatedUnemployed.id);
      if (index >= 0) {
        people.data[index].amount = updatedUnemployed.amount;
        await this.cacheManager.set(`peo-${vilId}`, people.data, this.cacheTTL);
      }
    }

    return people;
  }

  /**
   *
   */
  async createPeople(vilId: number, peopleType: PeopleTypes[]): Promise<People[]> {
    const dto = peopleType.map((x) => {
      return {
        amount: x.name === 'unemployed' ? 10 : 0,
        block: 0,
        peopleTypesId: x.id,
        villageId: vilId,
      };
    });
    await this.prisma.people.createMany({
      data: dto,
    });

    return (await this.findAll(vilId)).data;
  }

  /*
   * used for village attacks
   * block people cause they used for attack
   */
  async blockPeople(vilId: number, peopleBlocks: { num: number; peopleId: number }[]): Promise<void> {
    const updatePromises = peopleBlocks.map(({ peopleId, num }) =>
      this.prisma.people.update({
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
    peopleBlocks: { release: number; dead: number; captives: number; peopleId: number }[]
  ): Promise<void> {
    const allPeople = await this.findAll(vilId);
    const updatePromises = peopleBlocks
      .map(({ peopleId, release, captives, dead }) => {
        const target = allPeople.data.find((p) => p.id === peopleId);
        if (!target) return undefined;

        return this.prisma.people.update({
          where: { id: peopleId, villageId: vilId },
          data: {
            block: target.block - release,
            amount: target.amount - dead - captives,
          },
        });
      })
      .filter((x) => x !== undefined);

    await Promise.all(updatePromises);
    await this.cacheManager.del('peo-' + vilId);
  }

  /*
   * automatic unemployed people increment
   */
  async updateUnemployed(vilId: number, peopleRate: number, max: number, allPeople: People[]): Promise<People | null> {
    const now = new Date(Date.now());
    const unemployedType = await this.peopleTypesService.findOne({ peopleName: 'unemployed' });
    if (!unemployedType) {
      return null;
    }

    //find unemployed
    const unemployed = allPeople.find((x) => x.peopleTypesId === unemployedType.id);
    if (!unemployed) {
      return null;
    }
    const numOfVillagePeople = allPeople.reduce(
      (personTotal, person) => (person.peopleTypesId !== unemployedType.id ? personTotal + person.amount : 0),
      0
    );
    const newAmount = Math.min(max - numOfVillagePeople, this.calculateUnemployedAmount(unemployed, peopleRate, now));

    //update only then new amount changed
    if (unemployed.amount !== newAmount && newAmount >= 0) {
      const updated = await this.prisma.people.update({
        where: { id: unemployed.id, villageId: vilId },
        data: {
          amount: newAmount,
        },
      });

      return updated;
    } else return null;
  }

  /*
   * automatic unemployed people increment
   */
  async useForBuildingOrPeople(
    vilId: number,
    requiredPeople: { peopleTypesId: number; value: number }[]
  ): Promise<boolean> {
    // const now = new Date(Date.now());
    const workerType = await this.peopleTypesService.findOne({ peopleName: 'worker' });
    if (!workerType) return false;

    const workers = await this.findOneByPeopleTypeId(vilId, workerType.id);
    if (!workers) return false;

    await Promise.all(
      requiredPeople.map(async (req) => {
        const person = await this.findOneByPeopleTypeId(vilId, req.peopleTypesId);
        if (!person || person.amount < req.value) {
          return false;
        }

        const updatedAmount = person.amount - req.value;
        const updatedWorkerAmount = workers.amount + req.value;

        await Promise.all([
          this.prisma.people.update({
            where: { id: person.id, villageId: vilId },
            data: {
              // updatedAt: now,
              amount: updatedAmount,
            },
          }),
          this.prisma.people.update({
            where: { id: workers.id, villageId: vilId },
            data: {
              // updatedAt: now,
              amount: updatedWorkerAmount,
            },
          }),
        ]);
      })
    );

    await this.cacheManager.del(`peo-${vilId}`);
    return true;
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
    const now = new Date(Date.now());

    //create a Map to store the updates
    const updatesMap = new Map<number, { id: number; amount: number; updatedAt: Date }>();
    let newAmount = 0;
    //process the 'add' updates
    for (const cap of captured.add) {
      const peo = await this.findOneByPeopleTypeId(vilId, cap.peopleTypeId);
      if (!peo) return false;

      newAmount = peo.amount + cap.num;

      updatesMap.set(peo.id, {
        id: peo.id,
        amount: newAmount,
        updatedAt: now,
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
          updatedAt: now,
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
            // updatedAt,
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
    const unemployed = await this.findUnemployed(vilId);
    if (!unemployed) {
      return false;
    }

    await Promise.all([
      this.prisma.people.update({
        where: { id: peopleId, villageId: vilId },
        data: { amount: { decrement: num } },
      }),
      this.prisma.people.update({
        where: { id: unemployed.id, villageId: vilId },
        data: { amount: { increment: num } },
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
    const villagePeople = (await this.findAll(villageId)).data.filter((person) =>
      eligiblePeopleTypes.some((type) => type.id === person.peopleTypesId)
    );

    let wasModified = false;
    let remainingCount = count;
    //reduce the amount of people based on famine and available numbers
    for (const person of villagePeople) {
      const availableAmount = person.amount - person.block;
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

  /**
   * Calculates the new amount for a given people based on its type.
   * For coin-type people, the function also considers the user's
   * friend rewards as an additional reward.
   *
   * @param {object} peo - The people object for which the new amount
   *  needs to be calculated.
   * @param {Date} now - The current date and time.
   * @returns {Promise<number>} - The calculated new amount
   * for the people.
   */
  private calculateUnemployedAmount(peo: People, rate: number, now: Date): number {
    const hours = this.generalService.getDifferenceInHours(peo.updatedAt, now);
    return Math.round(peo.amount + hours * rate);
  }
}
