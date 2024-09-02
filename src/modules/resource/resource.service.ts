import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from 'src/shared/services/config.service';
import { PrismaService } from 'src/shared/services/prisma.service';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import { IUserPayload } from 'src/shared/decorators/user-payload.decorator';
import { Prisma, Resource } from '@prisma/client';
import { GeneralService } from 'src/shared/services/general.service';
import { ResourceTypesService } from './resourceTypes.service';
import { ResourceFixTypes } from 'src/shared/types/resourceTypes.type';
import { LootItem } from '../village/dtos/battleReport';

@Injectable()
export class ResourceService {
  cacheTTL: number = 30000;
  amountUpdateTime: number = 1;

  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private readonly configService: ConfigService,
    private readonly generalService: GeneralService,
    private readonly resourceTypesService: ResourceTypesService
  ) {
    this.cacheTTL = +configService.get<string>('RESOURCE_CACHE_TTL');
    this.amountUpdateTime = +configService.get<string>('RESOURCE_AUTOMATIC_UPDATE_TIME');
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
    return this.updateOne(user, resource.data);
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
  async updateRatesAndMax(
    user: IUserPayload,
    resource: { id?: number; typeId?: number; rate: number; max: number }[]
  ): Promise<void> {
    // update parallel
    await Promise.all(
      resource.map(async (res) => {
        await this.prisma.resource.update({
          where: { id: res.id, resourceTypesId: res.typeId, usersId: user.id },
          data: {
            rate: res.rate ? { increment: res.rate } : undefined,
            maximum: res.max ? { increment: res.max } : undefined,
          },
        });
      })
    );

    await this.resetCache(user);
  }

  /**
   *
   */
  async updateAmountsRegularly(user: IUserPayload, resource: Resource[]): Promise<Resource[]> {
    const updates = resource.map((res) => {
      const newAmount = this.calculateNewAmount(res);

      return {
        id: res.id,
        usersId: user.id,
        amount: newAmount,
      };
    });

    // update parallel
    const updatedResources = await Promise.all(
      updates.map(async (update) => {
        const { id, usersId, amount } = update;
        const updatedResource = await this.prisma.resource.update({
          where: { id, usersId },
          data: { amount: amount },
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
    values?: { amount?: number; price?: number; rate?: number; maximum?: number }
  ): Promise<Resource> {
    // calculate new amount
    const newAmount = this.calculateNewAmount(
      resource,
      action
        ? {
            action,
            amount: values.amount,
          }
        : undefined
    );

    //remove if it is stored in the cache
    await this.resetCache(user);

    return this.prisma.resource.update({
      where: { id: resource.id },
      data: {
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
    const updates = await Promise.all(
      loots.map(async (loot) => {
        const res = await this.findOneByResourceTypeId(user, loot.resourceTypesId);
        const newAmount = this.calculateNewAmount(res.data, {
          action,
          amount: loot.amount,
        });

        return {
          id: res.data.id,
          usersId: user.id,
          amount: newAmount,
        };
      })
    );

    //update parallel
    await Promise.all(
      updates.map(async (update) => {
        const { id, usersId, amount } = update;
        const updatedResource = await this.prisma.resource.update({
          where: { id, usersId },
          data: { amount: amount },
        });
        return updatedResource;
      })
    );

    //clear from cache
    this.resetCache(user);
  }

  /*
   *
   */
  async updateRates(user: IUserPayload, resourceTypeId: number, action: 'add' | 'sub', rate: number): Promise<void> {
    const resource = (await this.findOneByResourceTypeId(user, resourceTypeId)).data;

    // calculate new amount
    const newAmount = this.calculateNewAmount(resource);

    // remove if it is stored in the cache
    await this.resetCache(user);

    // update resource
    await this.prisma.resource.update({
      where: { id: resource.id },
      data: {
        amount: newAmount,
        rate: action === 'add' ? { increment: rate } : { decrement: rate },
      } as Prisma.ResourceUpdateManyMutationInput,
    });
  }

  /*
   *
   */
  async useForBuildingOrPeople(
    user: IUserPayload,
    requiredResources: { resourceTypesId: number; value: number }[]
  ): Promise<void> {
    const updates = await Promise.all(
      requiredResources.map(async (req) => {
        const res = await this.findOneByResourceTypeId(user, req.resourceTypesId);

        const newAmount = this.calculateNewAmount(res.data, {
          action: 'sub',
          amount: req.value,
        });

        return {
          id: res.data.id,
          usersId: user.id,
          amount: newAmount,
        };
      })
    );

    // update parallel
    await Promise.all(
      updates.map(async (update) => {
        const { id, usersId, amount } = update;
        const updatedResource = await this.prisma.resource.update({
          where: { id, usersId },
          data: { amount: amount },
        });
        return updatedResource;
      })
    );

    //clear from cache
    this.resetCache(user);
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
  private calculateNewAmount(res: any, loot?: { action: 'add' | 'sub'; amount: number }): number | undefined {
    let newAmount: number | undefined = undefined;
    const now = new Date();

    if (res.amount > res.maximum) {
      newAmount = res.maximum;
    } else {
      const hours = this.generalService.getDifferenceInHours(res.updatedAt, now);
      const rateAmount = Math.ceil(res.amount + hours * res.rate);
      newAmount = Math.min(rateAmount, res.maximum);

      if (loot) {
        newAmount =
          loot.action === 'add' ? Math.min(newAmount + loot.amount, res.maximum) : Math.max(newAmount - loot.amount, 0);
      }
    }

    return newAmount;
  }
}
