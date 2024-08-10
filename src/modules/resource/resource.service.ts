import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from 'src/shared/services/config.service';
import { PrismaService } from 'src/shared/services/prisma.service';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import { IUserPayload } from 'src/shared/decorators/user-payload.decorator';
import { Prisma, Resource } from '@prisma/client';
import { GeneralService } from 'src/shared/services/general.service';
import { ResourceTypesService } from './resourceTypes.service';
import { ResourceFixTypes } from 'src/shared/types/resourceTypes.type';
import { FriendsService } from '../friends/friends.service';
import { LootItem } from '../village/dtos/battleReport';

@Injectable()
export class ResourceService {
  cacheTTL: number = 30000;
  amountUpdateTime: number = 1;
  coinMaxTimeConstraint: number = 12;
  coinMinTimeConstraint: number = 0.1;

  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private readonly configService: ConfigService,
    private readonly generalService: GeneralService,
    private readonly resourceTypesService: ResourceTypesService,
    private readonly friendsService: FriendsService
  ) {
    this.cacheTTL = +configService.get<string>('RESOURCE_CACHE_TTL');
    this.amountUpdateTime = +configService.get<string>('RESOURCE_AUTOMATIC_UPDATE_TIME');
    this.coinMaxTimeConstraint = +configService.get<string>('RESOURCE_COIN_MAX_TIME_CONSTRAINT');
    this.coinMinTimeConstraint = +configService.get<string>('RESOURCE_COIN_MIN_TIME_CONSTRAINT');
  }

  /**
   *
   */
  async setCache(user: IUserPayload, resources: Resource[]): Promise<void> {
    await this.cacheManager.del('re-' + user.username);
    await this.cacheManager.set('re-' + user.username, resources, this.cacheTTL);
  }

  /**
   *
   */
  async resetCache(user: IUserPayload): Promise<void> {
    await this.cacheManager.del('re-' + user.username);
  }

  /**
   *
   */
  async findOneByResourceId(user: IUserPayload, resourceId: number): Promise<{ type: 'cache' | 'db'; data: Resource }> {
    const cache = await this.cacheManager.get('re-' + user.username);

    let resource: Resource;
    if (!cache) {
      resource = await this.prisma.resource.findFirst({
        where: { id: resourceId, usersId: user.id },
      });
      return { type: 'db', data: resource };
    } else {
      resource = (cache as Resource[]).find((x) => x.id === resourceId);
      return { type: 'cache', data: resource };
    }
  }

  /**
   *
   */
  async findOneByResourceTypeId(
    user: IUserPayload,
    resourceTypeId: number
  ): Promise<{ type: 'cache' | 'db'; data: Resource }> {
    const cache = await this.cacheManager.get('re-' + user.username);

    let resource: Resource;
    if (!cache) {
      resource = await this.prisma.resource.findFirst({
        where: { usersId: user.id, resourceTypesId: resourceTypeId },
      });
      return { type: 'db', data: resource };
    } else {
      resource = (cache as Resource[]).find((x) => x.resourceTypesId === resourceTypeId);
      return { type: 'cache', data: resource };
    }
  }

  /**
   *
   */
  async findOneByResourceTypeName(
    user: IUserPayload,
    resourceTypeName: ResourceFixTypes
  ): Promise<{ type: 'cache' | 'db'; data: Resource }> {
    const cache = await this.cacheManager.get('re-' + user.username);

    const resourceType = (await this.resourceTypesService.findAll()).find((x) => x.name === resourceTypeName);

    let resource: Resource;
    if (!cache) {
      resource = await this.prisma.resource.findFirst({
        where: { usersId: user.id, resourceTypesId: resourceType.id },
      });
      return { type: 'db', data: resource };
    } else {
      resource = (cache as Resource[]).find((x) => x.resourceTypesId === resourceType.id);
      return { type: 'cache', data: resource };
    }
  }

  /**
   *
   */
  async findOneAndUpdate(user: IUserPayload, resourceTypeId: number): Promise<Resource> {
    const resource = await this.findOneByResourceTypeId(user, resourceTypeId);

    //update resource until now
    return this.updateOne(user, resource.data, undefined, { withoutTimeConstraint: true });
  }

  /**
   *
   */
  async findAll(user: IUserPayload): Promise<{ type: 'cache' | 'db'; data: Resource[] }> {
    //cache section
    const cache = await this.cacheManager.get('re-' + user.username);
    if (cache) return { type: 'cache', data: cache as Resource[] };

    const resource = await this.prisma.resource.findMany({ where: { usersId: user.id } });

    return { type: 'db', data: resource.sort((a, b) => a.resourceTypesId - b.resourceTypesId) };
  }

  /**
   *
   */
  async create(createDto: Prisma.ResourceCreateManyInput[]): Promise<void> {
    await this.prisma.resource.createMany({
      data: createDto,
      skipDuplicates: true,
    });
  }

  /**
   *
   */
  async updateRates(user: IUserPayload, resource: { resId: number; rate: number }[]): Promise<void> {
    const now = new Date();
    const updates = await Promise.all(
      resource.map(async (res) => {
        const target = await this.findOneByResourceId(user, res.resId);
        return {
          id: target.data.id,
          usersId: user.id,
          rate: target.data.rate + res.rate,
          updatedAt: now,
        };
      })
    );

    // update parallel
    await Promise.all(
      updates.map(async (update) => {
        const { id, usersId, rate, updatedAt } = update;
        await this.prisma.resource.update({
          where: { id, usersId },
          data: { updatedAt, rate },
        });
      })
    );

    await this.cacheManager.del('re-' + user.username);
  }

  /**
   *
   */
  async updateAmountsRegularly(user: IUserPayload, resource: Resource[]): Promise<Resource[]> {
    const now = new Date();
    const resourceTypes = await this.resourceTypesService.findAll();
    const updates = await Promise.all(
      resource.map(async (res) => {
        const newAmount = await this.calculateNewAmount(user, res, resourceTypes, now);

        return {
          id: res.id,
          usersId: user.id,
          amount: newAmount,
          updatedAt: now,
        };
      })
    );

    // update parallel
    const updatedResources = await Promise.all(
      updates.map(async (update) => {
        const { id, usersId, amount, updatedAt } = update;
        const updatedResource = await this.prisma.resource.update({
          where: { id, usersId },
          data: { updatedAt, amount: amount },
        });
        return updatedResource;
      })
    );

    return updatedResources.sort((a, b) => a.resourceTypesId - b.resourceTypesId);
  }

  /*
   *
   */
  async updateOne(
    user: IUserPayload,
    resource: Resource,
    action?: 'add' | 'sub',
    values?: { amount?: number; price?: number; rate?: number; maximum?: number; withoutTimeConstraint?: boolean }
  ): Promise<Resource> {
    const now = new Date();
    const resourceTypes = await this.resourceTypesService.findAll();

    // calculate new amount
    const newAmount = await this.calculateNewAmount(
      user,
      resource,
      resourceTypes,
      now,
      action
        ? {
            action,
            amount: values.amount,
          }
        : undefined,
      values.withoutTimeConstraint
    );

    //remove if it is stored in the cache
    await this.cacheManager.del('re-' + user.username);

    return this.prisma.resource.update({
      where: { id: resource.id },
      data: {
        updatedAt: now,
        amount: newAmount,
        price: values.price,
        rate: values.rate,
        maximum: values.maximum,
      } as Prisma.ResourceUpdateManyMutationInput,
    });
  }

  /*
   *
   */
  async updateLoots(user: IUserPayload, action: 'add' | 'sub', loots: LootItem[]): Promise<void> {
    const now = new Date();
    const resourceTypes = await this.resourceTypesService.findAll();

    const updates = await Promise.all(
      loots.map(async (loot) => {
        const res = await this.findOneByResourceTypeId(user, loot.resourceTypesId);
        const newAmount = await this.calculateNewAmount(
          user,
          res.data,
          resourceTypes,
          now,
          {
            action,
            amount: loot.amount,
          },
          true
        );

        return {
          id: res.data.id,
          usersId: user.id,
          amount: newAmount,
          updatedAt: now,
        };
      })
    );

    // update parallel
    const updatedResources = await Promise.all(
      updates.map(async (update) => {
        const { id, usersId, amount, updatedAt } = update;
        const updatedResource = await this.prisma.resource.update({
          where: { id, usersId },
          data: { updatedAt, amount: amount },
        });
        return updatedResource;
      })
    );

    // updating resources for target user
    this.setCache(
      user,
      updatedResources.sort((a, b) => a.resourceTypesId - b.resourceTypesId)
    );
  }

  /*
   *
   */
  async useForBuildingOrPeople(
    user: IUserPayload,
    requiredResources: { resourceTypesId: number; value: number }[]
  ): Promise<void> {
    const now = new Date();
    const resourceTypes = await this.resourceTypesService.findAll();

    const updates = await Promise.all(
      requiredResources.map(async (req) => {
        const res = await this.findOneByResourceTypeId(user, req.resourceTypesId);

        const newAmount = await this.calculateNewAmount(
          user,
          res.data,
          resourceTypes,
          now,
          {
            action: 'sub',
            amount: req.value,
          },
          true
        );

        return {
          id: res.data.id,
          usersId: user.id,
          amount: newAmount,
          updatedAt: now,
        };
      })
    );

    // update parallel
    const updatedResources = await Promise.all(
      updates.map(async (update) => {
        const { id, usersId, amount, updatedAt } = update;
        const updatedResource = await this.prisma.resource.update({
          where: { id, usersId },
          data: { updatedAt, amount: amount },
        });
        return updatedResource;
      })
    );

    // updating resources for target user
    this.setCache(
      user,
      updatedResources.sort((a, b) => a.resourceTypesId - b.resourceTypesId)
    );
  }

  /**
   * Calculates the new amount for a given resource based on its type.
   * For coin-type resources, the function also considers the user's
   * friend rewards as an additional reward.
   *
   * @param {object} res - The resource object for which the new amount
   *  needs to be calculated.
   * @param {object[]} resourceTypes - An array of resource type objects.
   * @param {Date} now - The current date and time.
   * @returns {Promise<number|undefined>} - The calculated new amount
   * for the resource, or `undefined` if the calculation fails.
   */
  private async calculateNewAmount(
    user: IUserPayload,
    res: any,
    resourceTypes: any[],
    now: Date,
    loot?: { action: 'add' | 'sub'; amount: number },
    withoutTimeConstraint: boolean = false
  ): Promise<number | undefined> {
    let newAmount: number | undefined = undefined;

    const resType = resourceTypes.find((x) => x.id === res.resourceTypesId);

    //for coin
    if (resType.name === 'coin') {
      const reward = await this.friendsService.findTotalRewards(user);
      const hours = Math.min(this.generalService.getDifferenceInHours(res.updatedAt, now), this.coinMaxTimeConstraint);
      if (hours < this.coinMinTimeConstraint && !withoutTimeConstraint) return newAmount;

      newAmount = res.amount + hours * (res.rate + reward);
      if (loot) {
        if (loot.action === 'add') {
          newAmount += loot.amount;
        } else {
          newAmount = Math.max(newAmount - loot.amount, 0);
        }
      }
    }
    //for others
    else {
      if (res.amount > res.maximum) {
        newAmount = res.maximum;
      } else {
        const hours = this.generalService.getDifferenceInHours(res.updatedAt, now);
        const rateAmount = Math.ceil(res.amount + hours * res.rate);
        newAmount = Math.min(rateAmount, res.maximum);

        if (loot) {
          newAmount =
            loot.action === 'add'
              ? Math.min(newAmount + loot.amount, res.maximum)
              : Math.max(newAmount - loot.amount, 0);
        }
      }
    }
    return newAmount;
  }
}
