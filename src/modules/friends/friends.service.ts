import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { PrismaService } from 'src/shared/services/prisma.service';
import { Friend } from '@prisma/client';
import { CreateFriendRefDto, GetFriendRefDto } from './dtos/friends.dto';
import { CustomCacheManagerService } from '../cache/cachManager.service';

@Injectable()
export class FriendsService {
  readonly cacheTTL: number = 30000;
  rewardPercent = 0.1;

  constructor(
    private prisma: PrismaService,
    private readonly cacheManager: CustomCacheManagerService,
    private readonly configService: ConfigService
  ) {
    this.cacheTTL = +(configService.get<string>('FRIENDS_CACHE_TTL') ?? 30000);
    this.rewardPercent = +(configService.get<string>('FRIENDS_REWARD') ?? 0.1);
  }

  /**
   *
   */
  calculateReward(rate: number, extra: number): number {
    return (rate + 0.5 * extra) * this.rewardPercent;
  }

  /**
   *
   */
  async setCache(userConfigId: number, resources: GetFriendRefDto[]): Promise<void> {
    await this.cacheManager.del(`friend-${userConfigId}`);
    await this.cacheManager.set(`friend-${userConfigId}`, resources, this.cacheTTL);
  }

  /**
   *
   */
  async getCache(userConfigId: number): Promise<GetFriendRefDto[] | null> {
    const cache = await this.cacheManager.get<GetFriendRefDto[]>(`friend-${userConfigId}`);
    if (cache) return cache;
    else return null;
  }

  /**
   *
   */
  async findOne(userConfigId: number, refConfigId: number): Promise<Friend | null> {
    //get reference
    const reference = await this.prisma.friend.findFirst({
      where: {
        usersConfigId: userConfigId,
        refUsersConfigId: refConfigId,
      },
    });

    return reference;
  }

  /**
   *
   */
  async findTotalRewards(userConfigId: number): Promise<number> {
    const cache = await this.getCache(userConfigId);
    if (cache) {
      return cache.reduce((total, friend) => total + friend.rate, 0);
    } else {
      const friend = await this.prisma.friend.findMany({
        where: {
          refUsersConfigId: userConfigId,
        },
      });
      const reward = friend.map((x) => x.rate).reduce((total, rate) => total + rate, 0);
      return reward;
    }
  }

  /**
   *
   */
  async findAllReferences(userConfigId: number): Promise<any[]> {
    //get all who ref you
    const friend = await this.prisma.friend.findMany({
      where: {
        refUsersConfigId: userConfigId,
      },
      include: {
        userConfig: true,
      },
    });
    return friend;
  }

  async create(createDto: CreateFriendRefDto): Promise<Friend> {
    await this.cacheManager.del(`friend-${createDto.refUsersConfigId}`);
    return this.prisma.friend.create({ data: createDto });
  }

  /*
   *
   */
  async updateOne(friendId: number, rate: number): Promise<Friend> {
    return this.prisma.friend.update({ where: { id: friendId }, data: { rate } });
  }
}
