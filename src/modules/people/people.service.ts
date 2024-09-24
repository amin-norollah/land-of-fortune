import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from 'src/shared/services/config.service';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import { PrismaService } from 'src/shared/services/prisma.service';

import { People, PeopleQueue } from '@prisma/client';
import { CapturedPerson } from '../attack/models/battleReport';
import { PeopleTypesService } from './peopleTypes.service';
import { GeneralService } from 'src/shared/services/general.service';
import { PeopleQueueService } from './peopleQueue.service';
import { PeopleTypes } from './dtos/peopleTypes';

@Injectable()
export class PeopleService {
  cacheTTL: number = 30000;

  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private readonly configService: ConfigService,
    private readonly peopleTypesService: PeopleTypesService,
    private readonly generalService: GeneralService,
    private readonly peopleQueueService: PeopleQueueService
  ) {
    this.cacheTTL = +configService.get<string>('PEOPLE_CACHE_TTL');
  }

  /**
   *
   */
  async findOneByPeopleTypeId(vilId: number, peopleTypesId: number): Promise<People> {
    const people = await this.findAll(vilId);
    return people.data.find((x) => x.peopleTypesId === peopleTypesId);
  }

  /**
   *
   */
  async findOneByPeopleId(vilId: number, peopleId: number): Promise<People> {
    const people = await this.findAll(vilId);
    return people.data.find((x) => x.id === peopleId);
  }

  /**
   *
   */
  async findUnemployed(vilId: number): Promise<People> {
    const type = await this.peopleTypesService.findOne({ peopleName: 'unemployed' });
    const people = await this.findAll(vilId);
    return people.data.find((x) => x.peopleTypesId === type.id);
  }

  /**
   *
   */
  async findSettlers(vilId: number): Promise<People> {
    const type = await this.peopleTypesService.findOne({ peopleName: 'settler' });
    const people = await this.findAll(vilId);
    return people.data.find((x) => x.peopleTypesId === type.id);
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
  async findAll(vilId: number): Promise<{ type: 'cache' | 'db'; data: People[] }> {
    //worker type
    const workerType = await this.peopleTypesService.findOne({ peopleName: 'worker' });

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
    inPeople: People[],
    peopleQueue: PeopleQueue[],
    workerType: PeopleTypes
  ) {
    //add new amount for each person
    const output = [];
    const worker = inPeople.find((x) => x.peopleTypesId === workerType.id);
    if (!worker) return inPeople;

    for (const person of inPeople) {
      if (person.peopleTypesId !== worker.id) {
        const addAmount = await this.peopleQueueService.applyQueuedPeople(vilId, person.id, worker.id, peopleQueue);
        output.push({
          ...person,
          amount: person.amount + addAmount,
        });
        worker.amount -= addAmount;
      }
    }
    output.push(worker);
    return output;
  }

  /**
   * find all people and update unemployed and update cache
   */
  async findAllAndUpdate(vilId: number, rate: number, max: number) {
    const people = await this.findAll(vilId);

    // console.log(vilId, people);

    //update unemployed
    const updatedUnemployed = await this.updateUnemployed(vilId, rate, max, people.data);

    //update cache
    if (updatedUnemployed) {
      const unemployed = people.data.find((x) => x.id === updatedUnemployed.id);
      if (unemployed) {
        unemployed.amount = updatedUnemployed.amount;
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
        amount: x.name === 'unemployed' ? 5 : 0,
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
    const updatePromises = peopleBlocks.map(({ peopleId, release, captives, dead }) => {
      const target = allPeople.data.find((p) => p.id === peopleId);
      return this.prisma.people.update({
        where: { id: peopleId, villageId: vilId },
        data: {
          block: target.block - release,
          amount: target.amount - dead - captives,
        },
      });
    });

    await Promise.all(updatePromises);
    await this.cacheManager.del('peo-' + vilId);
  }

  /*
   * automatic unemployed people increment
   */
  async updateUnemployed(vilId: number, peopleRate: number, max: number, allPeople: People[]): Promise<People> {
    const now = new Date();
    const unemployedType = await this.peopleTypesService.findOne({ peopleName: 'unemployed' });

    //find unemployed
    const unemployed = allPeople.find((x) => x.peopleTypesId === unemployedType.id);
    const numOfVillagePeople = allPeople.reduce(
      (personTotal, person) => (person.peopleTypesId !== unemployedType.id ? personTotal + person.amount : 0),
      0
    );
    const newAmount = Math.min(max - numOfVillagePeople, this.calculateUnemployedAmount(unemployed, peopleRate, now));

    //update only then new amount changed
    if (unemployed.amount !== newAmount) {
      const updated = await this.prisma.people.update({
        where: { id: unemployed.id, villageId: vilId },
        data: {
          // updatedAt: now,
          amount: newAmount,
        },
      });

      return updated;
    } else return undefined;
  }

  /*
   * automatic unemployed people increment
   */
  async useForBuildingOrPeople(
    vilId: number,
    requiredPeople: { peopleTypesId: number; value: number }[]
  ): Promise<void> {
    // const now = new Date();
    const workerType = await this.peopleTypesService.findOne({ peopleName: 'worker' });
    const workers = await this.findOneByPeopleTypeId(vilId, workerType.id);

    await Promise.all(
      requiredPeople.map(async (req) => {
        const person = await this.findOneByPeopleTypeId(vilId, req.peopleTypesId);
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

        return [person, workers];
      })
    );

    await this.cacheManager.del(`peo-${vilId}`);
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
  ): Promise<void> {
    const now = new Date();

    //create a Map to store the updates
    const updatesMap = new Map<number, { id: number; amount: number; updatedAt: Date }>();
    let newAmount = 0;
    //process the 'add' updates
    for (const cap of captured.add) {
      const peo = await this.findOneByPeopleTypeId(vilId, cap.peopleTypeId);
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

      //if the 'id' already exists in the Map, update the 'amount'
      if (updatesMap.has(peo.id)) {
        updatesMap.get(peo.id).amount = Math.max(updatesMap.get(peo.id).amount - cap.num, 0);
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
  }

  /*
   * dismiss warriors to let them change to some other types of people
   */
  async dismissUnits(vilId: number, peopleId: number, num: number): Promise<void> {
    const unemployed = await this.findUnemployed(vilId);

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
  }

  /**
   * Calculates the new amount for a given people based on its type.
   * For coin-type people, the function also considers the user's
   * friend rewards as an additional reward.
   *
   * @param {object} peo - The people object for which the new amount
   *  needs to be calculated.
   * @param {Date} now - The current date and time.
   * @returns {Promise<number|undefined>} - The calculated new amount
   * for the people, or `undefined` if the calculation fails.
   */
  private calculateUnemployedAmount(peo: People, rate: number, now: Date): number | undefined {
    let newAmount: number | undefined = undefined;

    const hours = this.generalService.getDifferenceInHours(peo.updatedAt, now);
    newAmount = Math.round(peo.amount + hours * rate);

    return newAmount;
  }
}
