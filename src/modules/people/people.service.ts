import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from 'src/shared/services/config.service';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import { PrismaService } from 'src/shared/services/prisma.service';
import { IUserPayload } from 'src/shared/decorators/user-payload.decorator';
import { People } from '@prisma/client';
import { CapturedPerson } from '../village/dtos/battleReport';
import { PeopleTypesService } from './peopleTypes.service';
import { GeneralService } from 'src/shared/services/general.service';

@Injectable()
export class PeopleService {
  cacheTTL: number = 30000;

  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private readonly configService: ConfigService,
    private readonly peopleTypesService: PeopleTypesService,
    private readonly generalService: GeneralService
  ) {
    this.cacheTTL = +configService.get<string>('PEOPLE_CACHE_TTL');
  }

  /**
   *
   */
  async findOneByPeopleTypeId(user: IUserPayload, vilId: number, peopleTypesId: number): Promise<People> {
    const people = await this.findAll(user, vilId);
    return people.data.find((x) => x.peopleTypesId === peopleTypesId);
  }

  /**
   *
   */
  async findAll(user: IUserPayload, vilId: number): Promise<{ type: 'cache' | 'db'; data: People[] }> {
    //cache section
    const cache = await this.cacheManager.get('peo-' + user.username);
    if (cache) return { type: 'cache', data: cache as People[] };

    const people = await this.prisma.people.findMany({ where: { villageId: vilId } });
    await this.cacheManager.set('peo-' + user.username, people, this.cacheTTL);
    return { type: 'db', data: people.sort((a, b) => a.peopleTypesId - b.peopleTypesId) };
  }

  /*
   * used for village attacks
   * block people cause they used for attack
   */
  async blockPeople(
    user: IUserPayload,
    vilId: number,
    peopleBlocks: { num: number; peopleId: number }[]
  ): Promise<void> {
    const updatePromises = peopleBlocks.map(({ peopleId, num }) =>
      this.prisma.people.update({
        where: { id: peopleId, villageId: vilId },
        data: { updatedAt: new Date(), block: num },
      })
    );

    await Promise.all(updatePromises);
    await this.cacheManager.del('peo-' + user.username);
  }

  /*
   * used for village attacks
   * release people after attack and apply dead ones
   */
  async releasePeople(
    user: IUserPayload,
    vilId: number,
    peopleBlocks: { release: number; dead: number; peopleId: number }[]
  ): Promise<void> {
    const allPeople = await this.findAll(user, vilId);
    const updatePromises = peopleBlocks.map(({ peopleId, release, dead }) => {
      const target = allPeople.data.find((p) => p.id === peopleId);
      return this.prisma.people.update({
        where: { id: peopleId, villageId: vilId },
        data: {
          updatedAt: new Date(),
          block: target.block - release,
          amount: target.amount - dead,
        },
      });
    });

    await Promise.all(updatePromises);
    await this.cacheManager.del('peo-' + user.username);
  }

  /*
   * automatic unemployed people increment
   */
  async updateUnemployed(user: IUserPayload, vilId: number): Promise<void> {
    const now = new Date();
    const farmersType = (await this.peopleTypesService.findAll()).find((x) => x.name === 'unemployed');

    //find farmers
    const farmers = await this.findOneByPeopleTypeId(user, vilId, farmersType.id);
    const newAmount = await this.calculateNewAmount(farmers, now);

    await this.prisma.people.update({
      where: { id: farmers.id, villageId: vilId },
      data: { updatedAt: now, amount: newAmount },
    });

    //remove from cache
    await this.cacheManager.del('peo-' + user.username);
  }

  /*
   * get reward of attack for attacker and
   * punishment for defenders
   */
  async updateCaptives(
    user: IUserPayload,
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
      const peo = await this.findOneByPeopleTypeId(user, vilId, cap.peopleTypeId);
      newAmount = peo.amount + cap.num;

      updatesMap.set(peo.id, {
        id: peo.id,
        amount: newAmount,
        updatedAt: now,
      });
    }

    //process the 'sub' updates
    for (const cap of captured.sub) {
      const peo = await this.findOneByPeopleTypeId(user, vilId, cap.peopleTypeId);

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
        const { id, amount, updatedAt } = update;
        const updatedResource = await this.prisma.people.update({
          where: { id, villageId: vilId },
          data: { updatedAt, amount: amount },
        });
        return updatedResource;
      })
    );

    //remove from cache
    await this.cacheManager.del('peo-' + user.username);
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
  private async calculateNewAmount(peo: People, now: Date): Promise<number | undefined> {
    let newAmount: number | undefined = undefined;

    const hours = this.generalService.getDifferenceInHours(peo.updatedAt, now);
    newAmount = Math.round(peo.amount + hours * peo.rate);

    return newAmount;
  }
}
