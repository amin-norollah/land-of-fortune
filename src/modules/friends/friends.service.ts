import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from 'src/shared/services/config.service';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import { PrismaService } from 'src/shared/services/prisma.service';
import { IUserPayload } from 'src/shared/decorators/user-payload.decorator';
import { Friends } from '@prisma/client';
import { CreateFriendRefDto, GetFriendRefDto } from './dtos/friends.dto';

@Injectable()
export class FriendsService {
  cacheTTL: number = 30000;
  rewardPercent = 0.05;

  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private readonly configService: ConfigService
  ) {
    this.cacheTTL = +configService.get<string>('FRIENDS_CACHE_TTL');
    this.rewardPercent = +configService.get<string>('FRIENDS_REWARD');
  }

  /**
   *
   */
  calculateReward(value: number): number {
    return value * this.rewardPercent;
  }

  /**
   *
   */
  async setCache(user: IUserPayload, resources: GetFriendRefDto[]): Promise<void> {
    await this.cacheManager.del('fr-' + user.username);
    await this.cacheManager.set('fr-' + user.username, resources, this.cacheTTL);
  }

  /**
   *
   */
  async getCache(user: IUserPayload): Promise<GetFriendRefDto[] | null> {
    const cache = await this.cacheManager.get('fr-' + user.username);
    if (cache) return cache as GetFriendRefDto[];
    else return null;
  }

  /**
   *
   */
  async findOne(user: IUserPayload, ref: string): Promise<Friends> {
    //get reference
    const reference = await this.prisma.friends.findFirst({
      where: {
        usersId: user.id,
        refUsersId: ref,
      },
    });

    return reference;
  }

  /**
   *
   */
  async findTotalRewards(user: IUserPayload): Promise<number> {
    const cache = await this.getCache(user);
    if (cache) {
      return cache.reduce((total, friend) => total + friend.rate, 0);
    } else {
      const friends = await this.prisma.friends.findMany({
        where: {
          refUsersId: user.id,
        },
      });
      const reward = friends.map((x) => x.rate).reduce((total, rate) => total + rate, 0);
      return reward;
    }
  }

  /**
   *
   */
  async findAllReferences(user: IUserPayload): Promise<any[]> {
    //get all who ref you
    const friends = await this.prisma.friends.findMany({
      where: {
        refUsersId: user.id,
      },
      include: {
        users: {
          include: {
            usersConfig: true,
          },
        },
      },
    });
    return friends;
  }

  async create(createDto: CreateFriendRefDto): Promise<Friends> {
    return this.prisma.friends.create({ data: createDto });
  }

  /*
   *
   */
  async updateOne(friendId: number, rate: number): Promise<Friends> {
    return this.prisma.friends.update({ where: { id: friendId }, data: { rate } });
  }
}
