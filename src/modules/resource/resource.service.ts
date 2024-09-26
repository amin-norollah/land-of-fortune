import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from 'src/shared/services/config.service';
import { PrismaService } from 'src/shared/services/prisma.service';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import { Prisma, Resource } from '@prisma/client';
import { GeneralService } from 'src/shared/services/general.service';
import { ResourceTypesService } from './resourceTypes.service';
import { ResourceFixTypes } from 'src/shared/types/resourceTypes.type';
import { LootItem } from '../attack/models/battleReport';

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
  async setCache(usersConfigId: number, resources: Resource[]): Promise<void> {
    await this.cacheManager.set(`res-${usersConfigId}`, resources, this.cacheTTL);
  }

  /**
   *
   */
  async resetCache(usersConfigId: number): Promise<void> {
    await this.cacheManager.del(`res-${usersConfigId}`);
  }

  /**
   *
   */
  async findOneByResourceId(
    usersConfigId: number,
    resourceId: number
  ): Promise<{ type: 'cache' | 'db'; data: Resource }> {
    const cache = await this.cacheManager.get(`res-${usersConfigId}`);

    let resource: Resource;
    if (!cache) {
      resource = await this.prisma.resource.findFirst({
        where: { id: resourceId, usersConfigId },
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
    usersConfigId: number,
    resourceTypeId: number
  ): Promise<{ type: 'cache' | 'db'; data: Resource }> {
    const cache = await this.cacheManager.get(`res-${usersConfigId}`);

    let resource: Resource;
    if (!cache) {
      resource = await this.prisma.resource.findFirst({
        where: { usersConfigId, resourceTypesId: resourceTypeId },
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
    usersConfigId: number,
    resourceTypeName: ResourceFixTypes
  ): Promise<{ type: 'cache' | 'db'; data: Resource }> {
    const cache = await this.cacheManager.get(`res-${usersConfigId}`);

    const resourceType = (await this.resourceTypesService.findAll()).find((x) => x.name === resourceTypeName);

    let resource: Resource;
    if (!cache) {
      resource = await this.prisma.resource.findFirst({
        where: { usersConfigId, resourceTypesId: resourceType.id },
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
  async findOneAndUpdate(usersConfigId: number, resourceTypeId: number): Promise<Resource> {
    const resource = await this.findOneByResourceTypeId(usersConfigId, resourceTypeId);

    //update resource until now
    return this.updateOne(usersConfigId, resource.data);
  }

  /**
   *
   */
  async findAll(usersConfigId: number): Promise<{ type: 'cache' | 'db'; data: Resource[] }> {
    //cache section
    const cache = await this.cacheManager.get(`res-${usersConfigId}`);
    if (cache) return { type: 'cache', data: cache as Resource[] };

    const resource = await this.prisma.resource.findMany({ where: { usersConfigId } });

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
    usersConfigId: number,
    updateValues: { typeId: number; rate: number; max: number }[]
  ): Promise<void> {
    let isModified = false;
    const resources = await this.findAll(usersConfigId);

    await Promise.all(
      updateValues.map(async (value) => {
        //only perform the update if rate or max has valid data
        if (value.rate > 0 || value.max > 0) {
          const index = resources.data.findIndex((x) => x.resourceTypesId === value.typeId);
          resources[index].rate += value.rate;
          resources[index].max += value.rate;
          isModified = true;

          await this.prisma.resource.update({
            where: { id: resources[index].id },
            data: {
              rate: value.rate ? { increment: value.rate } : undefined,
              maximum: value.max ? { increment: value.max } : undefined,
            },
          });
        }
      })
    );

    if (isModified) {
      await this.setCache(usersConfigId, resources.data);
    }
  }

  /**
   *
   */
  async updateAmountsRegularly(usersConfigId: number, resources: Resource[]): Promise<Resource[]> {
    const updates = resources
      .map((res) => {
        const newAmount = this.calculateNewAmount(res);

        if (newAmount !== res.amount)
          return {
            id: res.id,
            usersConfigId,
            amount: newAmount,
          };
        else return undefined;
      })
      .filter((x) => x !== undefined);

    // update parallel
    const updatedResources = await Promise.all(
      updates.map(async (update) => {
        const { id, usersConfigId, amount } = update;
        const updatedResource = await this.prisma.resource.update({
          where: { id, usersConfigId },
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
    usersConfigId: number,
    resource: Resource,
    action?: 'add' | 'sub',
    values?: { amount?: number; price?: number; rate?: number; maximum?: number; consume?: number }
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

    //remove from the cache if it is stored
    await this.resetCache(usersConfigId);

    return this.prisma.resource.update({
      where: { id: resource.id },
      data: {
        amount: newAmount,
        price: values.price,
        rate: values.rate,
        maximum: values.maximum,
        consume: values.consume,
      } as Prisma.ResourceUpdateManyMutationInput,
    });
  }

  /*
   *
   */
  async updateLoots(usersConfigId: number, action: 'add' | 'sub', loots: LootItem[]): Promise<void> {
    const updates = await Promise.all(
      loots.map(async (loot) => {
        const res = await this.findOneByResourceTypeId(usersConfigId, loot.resourceTypesId);
        const newAmount = this.calculateNewAmount(res.data, {
          action,
          amount: loot.amount,
        });

        return {
          id: res.data.id,
          usersConfigId,
          amount: newAmount,
        };
      })
    );

    //update parallel
    await Promise.all(
      updates.map(async (update) => {
        const { id, usersConfigId, amount } = update;
        const updatedResource = await this.prisma.resource.update({
          where: { id, usersConfigId },
          data: { amount: amount },
        });
        return updatedResource;
      })
    );

    //clear from cache
    this.resetCache(usersConfigId);
  }

  /*
   *
   */
  async updateRates(usersConfigId: number, resourceTypeId: number, action: 'add' | 'sub', rate: number): Promise<void> {
    const resource = (await this.findOneByResourceTypeId(usersConfigId, resourceTypeId)).data;

    // calculate new amount
    const newAmount = this.calculateNewAmount(resource);

    // remove if it is stored in the cache
    await this.resetCache(usersConfigId);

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
  async updateConsumptions(
    usersConfigId: number,
    resourceTypeId: number,
    action: 'add' | 'sub',
    consume: number
  ): Promise<void> {
    const resource = (await this.findOneByResourceTypeId(usersConfigId, resourceTypeId)).data;

    // calculate new amount
    const newAmount = this.calculateNewAmount(resource);

    // remove if it is stored in the cache
    await this.resetCache(usersConfigId);

    // update resource
    await this.prisma.resource.update({
      where: { id: resource.id },
      data: {
        amount: newAmount,
        consume: action === 'add' ? { increment: consume } : { decrement: consume },
      } as Prisma.ResourceUpdateManyMutationInput,
    });
  }

  /*
   *
   */
  async useForBuildingOrPeople(
    usersConfigId: number,
    requiredResources: { resourceTypesId: number; value: number; consume?: number }[]
  ): Promise<void> {
    const updates = await Promise.all(
      requiredResources.map(async (req) => {
        const res = await this.findOneByResourceTypeId(usersConfigId, req.resourceTypesId);

        const newAmount = this.calculateNewAmount(res.data, {
          action: 'sub',
          amount: req.value,
        });

        return {
          id: res.data.id,
          usersConfigId,
          amount: newAmount,
          consume: req.consume,
        };
      })
    );

    // update parallel
    await Promise.all(
      updates.map(async (update) => {
        const { id, usersConfigId, amount, consume } = update;
        const updatedResource = await this.prisma.resource.update({
          where: { id, usersConfigId },
          data: { amount: amount, consume: consume ? { increment: consume } : undefined },
        });
        return updatedResource;
      })
    );

    //clear from cache
    this.resetCache(usersConfigId);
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
  private calculateNewAmount(res: Resource, loot?: { action: 'add' | 'sub'; amount: number }): number {
    let newAmount: number = 0;
    const now = new Date();

    if (res.amount > res.maximum) {
      newAmount = res.maximum;
    } else {
      const hours = this.generalService.getDifferenceInHours(res.updatedAt, now);
      const rateAmount = Math.ceil(res.amount + hours * (res.rate - res.consume));
      newAmount = Math.min(rateAmount, res.maximum);

      if (loot) {
        newAmount =
          loot.action === 'add' ? Math.min(newAmount + loot.amount, res.maximum) : Math.max(newAmount - loot.amount, 0);
      }
    }

    return newAmount;
  }
}
