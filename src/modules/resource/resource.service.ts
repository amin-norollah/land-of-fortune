import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from 'src/shared/services/prisma.service';

import { Prisma } from '@prisma/client';
import { GeneralService } from 'src/shared/services/general.service';
import { ResourceTypesService } from './resourceTypes.service';
import { ResourceFixTypes } from 'src/shared/types/resourceTypes.type';
import { LootItem } from '../attack/models/battleReport';
import { CustomCacheManagerService } from '../cache/cachManager.service';
import { ResourceWithConsumption } from './dtos/resource.dto';

@Injectable()
export class ResourceService {
  readonly cacheTTL: number = 30000;
  amountUpdateTime: number = 1;

  constructor(
    private prisma: PrismaService,
    private readonly cacheManager: CustomCacheManagerService,
    private readonly configService: ConfigService,
    private readonly generalService: GeneralService,
    private readonly resourceTypesService: ResourceTypesService
  ) {
    this.cacheTTL = +(configService.get<string>('RESOURCE_CACHE_TTL') ?? 3000);
    this.amountUpdateTime = +(configService.get<string>('RESOURCE_AUTOMATIC_UPDATE_TIME') ?? 1);
  }

  /**
   *
   */
  async setCache(usersConfigId: number, resources: ResourceWithConsumption[]): Promise<void> {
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
  ): Promise<{ type: 'cache' | 'db'; data: ResourceWithConsumption | null }> {
    const cache = await this.cacheManager.get<ResourceWithConsumption[]>(`res-${usersConfigId}`);

    let resource: ResourceWithConsumption | null | undefined;
    if (!cache) {
      resource = await this.prisma.resource.findFirst({
        where: { id: resourceId, usersConfigId },
        include: { consumption: true },
      });
      return { type: 'db', data: resource };
    } else {
      resource = cache.find((x) => x.id === resourceId);
      return { type: 'cache', data: resource ?? null };
    }
  }

  /**
   *
   */
  async findOneByResourceTypeId(
    usersConfigId: number,
    resourceTypeId: number
  ): Promise<{ type: 'cache' | 'db'; data: ResourceWithConsumption | null }> {
    const cache = await this.cacheManager.get<ResourceWithConsumption[]>(`res-${usersConfigId}`);

    let resource: ResourceWithConsumption | null | undefined;
    if (!cache) {
      resource = await this.prisma.resource.findFirst({
        where: { usersConfigId, resourceTypesId: resourceTypeId },
        include: { consumption: true },
      });
      return { type: 'db', data: resource };
    } else {
      resource = cache.find((x) => x.resourceTypesId === resourceTypeId);
      return { type: 'cache', data: resource ?? null };
    }
  }

  /**
   *
   */
  async findOneByResourceTypeName(
    usersConfigId: number,
    resourceTypeName: ResourceFixTypes
  ): Promise<{ type: 'cache' | 'db' | 'error'; data: ResourceWithConsumption | null }> {
    const cache = await this.cacheManager.get<ResourceWithConsumption[]>(`res-${usersConfigId}`);

    const resourceType = (await this.resourceTypesService.findAll()).find((x) => x.name === resourceTypeName);

    if (!resourceType) return { type: 'error', data: null };

    let resource: ResourceWithConsumption | null | undefined;
    if (!cache) {
      resource = await this.prisma.resource.findFirst({
        where: { usersConfigId, resourceTypesId: resourceType.id },
        include: { consumption: true },
      });
      return { type: 'db', data: resource };
    } else {
      resource = cache.find((x) => x.resourceTypesId === resourceType.id);
      return { type: 'cache', data: resource ?? null };
    }
  }

  /**
   *
   */
  async findOneAndUpdate(usersConfigId: number, resourceTypeId: number): Promise<ResourceWithConsumption | null> {
    const resource = await this.findOneByResourceTypeId(usersConfigId, resourceTypeId);

    //update resource until now
    if (resource.data) {
      return this.updateOne(usersConfigId, resource.data);
    } else return null;
  }

  /**
   *
   */
  async findAll(
    usersConfigId: number,
    forceDb: boolean = false
  ): Promise<{ type: 'cache' | 'db'; data: ResourceWithConsumption[] }> {
    //cache section
    if (!forceDb) {
      const cache = await this.cacheManager.get<ResourceWithConsumption[]>(`res-${usersConfigId}`);
      if (cache) return { type: 'cache', data: cache };
    }

    const resource = await this.prisma.resource.findMany({ where: { usersConfigId }, include: { consumption: true } });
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
    const resources = await this.findAll(usersConfigId);
    let isModified = false;

    const updateResource = async (
      resource: ResourceWithConsumption,
      value: { typeId: number; rate: number; max: number }
    ) => {
      resource.rate += value.rate;
      resource.maximum += value.max;
      isModified = true;

      await this.prisma.resource.update({
        where: { id: resource.id },
        data: {
          rate: value.rate ? { increment: value.rate } : undefined,
          maximum: value.max ? { increment: value.max } : undefined,
        },
      });
    };

    await Promise.all(
      updateValues.map(async (value) => {
        if (value.rate > 0 || value.max > 0) {
          const resource = resources.data.find((x) => x.resourceTypesId === value.typeId);
          if (resource) {
            await updateResource(resource, value);
          }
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
  async updateAmountsRegularly(
    usersConfigId: number,
    resources: ResourceWithConsumption[]
  ): Promise<ResourceWithConsumption[]> {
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
        const { id, usersConfigId, amount } = update!;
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
    resource: ResourceWithConsumption,
    action?: 'add' | 'sub',
    values?: { amount?: number; price?: number; rate?: number; maximum?: number; consume?: number }
  ): Promise<ResourceWithConsumption> {
    // calculate new amount
    const newAmount = this.calculateNewAmount(
      resource,
      action && values
        ? {
            action,
            amount: values.amount!,
          }
        : undefined
    );

    //remove from the cache if it is stored
    await this.resetCache(usersConfigId);

    return this.prisma.resource.update({
      where: { id: resource.id },
      data: {
        amount: newAmount,
        price: values?.price,
        rate: values?.rate,
        maximum: values?.maximum,
        consumption: values?.consume
          ? {
              upsert: {
                create: {
                  value: values.consume,
                },
                update: {
                  value: action === 'add' ? { increment: values.consume } : { decrement: values.consume },
                },
              },
            }
          : undefined,
      },
      include: {
        consumption: true,
      },
    });
  }

  /*
   *
   */
  async updateLoots(usersConfigId: number, action: 'add' | 'sub', loots: LootItem[]): Promise<void> {
    const updates = await Promise.all(
      loots.map(async (loot) => {
        const res = await this.findOneByResourceTypeId(usersConfigId, loot.resourceTypesId);
        if (!res.data) {
          return undefined;
        }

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
      updates
        .filter((x) => x !== undefined)
        .map(async (update) => {
          const { id, usersConfigId, amount } = update!;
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
  async updateRates(
    usersConfigId: number,
    resourceTypeId: number,
    action: 'add' | 'sub',
    rate: number
  ): Promise<boolean> {
    const resource = (await this.findOneByResourceTypeId(usersConfigId, resourceTypeId)).data;
    if (!resource) return false;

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

    return true;
  }

  /*
   *
   */
  async updateConsumptions(
    usersConfigId: number,
    resourceTypeId: number,
    action: 'add' | 'sub',
    consume: number
  ): Promise<boolean> {
    const resource = (await this.findOneByResourceTypeId(usersConfigId, resourceTypeId)).data;
    if (!resource) return false;

    // calculate new amount
    const newAmount = this.calculateNewAmount(resource);

    // remove if it is stored in the cache
    await this.resetCache(usersConfigId);

    // update resource
    await this.prisma.resource.update({
      where: { id: resource.id },
      data: {
        amount: newAmount,
        consumption: {
          upsert: {
            create: {
              value: consume,
            },
            update: {
              value: action === 'add' ? { increment: consume } : { decrement: consume },
            },
          },
        },
      },
      include: {
        consumption: true,
      },
    });
    return true;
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
        if (!res.data) return undefined;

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
      updates
        .filter((x) => x !== undefined)
        .map(async (update) => {
          const { id, usersConfigId, amount, consume } = update!;
          //with upsert consumption if exist
          const updatedResource = await this.prisma.resource.update({
            where: {
              id,
              usersConfigId,
            },
            data: {
              amount: amount,
              consumption: consume
                ? {
                    upsert: {
                      create: {
                        value: consume,
                      },
                      update: {
                        value: { increment: consume },
                      },
                    },
                  }
                : undefined,
            },
            include: {
              consumption: true,
            },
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
  private calculateNewAmount(res: ResourceWithConsumption, loot?: { action: 'add' | 'sub'; amount: number }): number {
    let newAmount: number = 0;
    const now = new Date(Date.now());

    if (res.amount > res.maximum) {
      newAmount = res.maximum;
    } else {
      const hours = this.generalService.getDifferenceInHours(res.updatedAt, now);
      const rateAmount = Math.ceil(res.amount + hours * (res.rate - (res.consumption?.value || 0)));
      newAmount = Math.min(rateAmount, res.maximum);

      if (loot) {
        newAmount =
          loot.action === 'add' ? Math.min(newAmount + loot.amount, res.maximum) : Math.max(newAmount - loot.amount, 0);
      }
    }

    return newAmount;
  }
}
