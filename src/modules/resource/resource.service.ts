import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from 'src/shared/services/config.service';
import { PrismaService } from 'src/shared/services/prisma.service';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import { IUserPayload } from 'src/shared/decorators/user-payload.decorator';
import { Prisma, Resource } from '@prisma/client';
import { GeneralService } from 'src/shared/services/general.service';

@Injectable()
export class ResourceService {
  cacheTTL: number = 30000;

  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private readonly configService: ConfigService,
    private readonly generalService: GeneralService
  ) {
    this.cacheTTL = +configService.get<string>('RESOURCE_CACHE_TTL');
  }

  /**
   *
   */
  async setCache(user: IUserPayload, resources: Resource[]): Promise<void> {
    await this.cacheManager.del(user.username);
    await this.cacheManager.set(user.username, resources, this.cacheTTL);
  }

  /**
   *
   */
  async findAll(user: IUserPayload): Promise<{ type: 'cache' | 'db'; data: Resource[] }> {
    //cache section
    const cache = await this.cacheManager.get(user.username);
    if (cache) return { type: 'cache', data: cache as Resource[] };

    const resource = await this.prisma.resource.findMany({ where: { usersId: user.id } });

    return { type: 'db', data: resource };
  }

  /**
   *
   */
  async create(user: IUserPayload, createDto: Prisma.ResourceCreateManyInput[]): Promise<void> {
    await this.prisma.resource.createMany({
      data: createDto,
      skipDuplicates: true,
    });
  }

  /*
   *
   */
  async updateAmounts(user: IUserPayload, resource: Resource[]): Promise<Resource[]> {
    const now = new Date();
    const updates = resource.map((res) => {
      const hours = this.generalService.getDifferenceInHours(res.updatedAt, now);
      const newAmount = hours * res.rate;
      return {
        where: { id: res.id, usersId: user.id },
        data: { updatedAt: now, amount: newAmount },
      };
    });

    await this.prisma.resource.updateMany({
      data: updates,
    });

    return resource.map((res) => ({
      ...res,
      amount: updates.find((u) => u.where.id === res.id)?.data.amount || res.amount,
      updatedAt: now,
    }));
  }

  /*
   *
   */
  async updateRateAndMaximum(
    user: IUserPayload,
    resource: Resource,
    values: { rate?: number; maximum?: number }
  ): Promise<Resource> {
    const now = new Date();
    const hours = this.generalService.getDifferenceInHours(resource.updatedAt, now);
    const newAmount = hours * resource.rate;

    //remove if it is stored in the cache
    this.cacheManager.del(user.username);

    return this.prisma.resource.update({
      where: { id: resource.id },
      data: { rate: values.rate, maximum: values.maximum, amount: newAmount, updatedAt: now },
    });
  }

  /*
   *
   */
  async updatePrice(user: IUserPayload, resource: Resource, price: number): Promise<Resource> {
    const now = new Date();
    const hours = this.generalService.getDifferenceInHours(resource.updatedAt, now);
    const newAmount = hours * resource.rate;

    //remove if it is stored in the cache
    this.cacheManager.del(user.username);

    return this.prisma.resource.update({
      where: { id: resource.id },
      data: { price, amount: newAmount, updatedAt: now },
    });
  }
}
