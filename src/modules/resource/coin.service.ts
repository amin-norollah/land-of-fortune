import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from 'src/shared/services/config.service';
import { PrismaService } from 'src/shared/services/prisma.service';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import { Coin } from '@prisma/client';
import { GeneralService } from 'src/shared/services/general.service';
import { FriendsService } from '../friends/friends.service';
import { CreateCoinDto } from './dtos/coin.dto';

@Injectable()
export class CoinService {
  cacheTTL: number = 30000;
  coinMaxTimeConstraint: number = 12;
  coinMinTimeConstraint: number = 0.1;

  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private readonly configService: ConfigService,
    private readonly generalService: GeneralService,
    private readonly friendsService: FriendsService
  ) {
    this.cacheTTL = +configService.get<string>('RESOURCE_CACHE_TTL');
    this.coinMaxTimeConstraint = +configService.get<string>('RESOURCE_COIN_MAX_TIME_CONSTRAINT');
    this.coinMinTimeConstraint = +configService.get<string>('RESOURCE_COIN_MIN_TIME_CONSTRAINT');
  }

  /**
   *
   */
  async setCache(usersConfigId: number, coin: Coin): Promise<Coin> {
    await this.cacheManager.del(`coin-${usersConfigId}`);
    await this.cacheManager.set(`coin-${usersConfigId}`, coin, this.cacheTTL);
    return coin;
  }

  /**
   *
   */
  async resetCache(usersConfigId: number): Promise<void> {
    await this.cacheManager.del(`coin-${usersConfigId}`);
  }

  /**
   *
   */
  async findOneOrCreate(usersConfigId: number): Promise<Coin | null> {
    //cache section
    const cache = await this.cacheManager.get<Coin>(`coin-${usersConfigId}`);
    if (cache) return cache;

    //get from db
    let coin = await this.prisma.coin.findFirst({ where: { usersConfigId } });

    //create coin for first time
    if (!coin) coin = await this.create(usersConfigId);

    //set to cache and retrieve coin data
    return this.setCache(usersConfigId, coin);
  }

  /**
   *
   */
  private async create(usersConfigId: number): Promise<Coin> {
    const createDto: CreateCoinDto = {
      amount: 0,
      rate: 50,
      extra: 0,
      updatedAt: new Date(),
      usersConfigId: usersConfigId,
    };
    return this.prisma.coin.create({
      data: createDto,
    });
  }

  /**
   *
   */
  async updateRates(usersConfigId: number, extraRate: number): Promise<Coin> {
    const now = new Date();

    const coin = await this.findOneOrCreate(usersConfigId);

    //calculate coin and friends rate(extra field)
    const newAmount = this.calculateNewAmount(coin, now, undefined, true);
    const newExtra = await this.friendsService.findTotalRewards(usersConfigId);

    //update only then new amount changed
    const newCoin = await this.prisma.coin.update({
      where: { usersConfigId },
      data: { updatedAt: now, amount: newAmount, rate: { increment: extraRate }, extra: newExtra },
    });

    return await this.setCache(usersConfigId, newCoin);
  }

  /*
   *
   */
  async claimCoins(usersConfigId: number): Promise<Coin> {
    const now = new Date();

    const coin = await this.findOneOrCreate(usersConfigId);

    //calculate coin and friends rate(extra field)
    const newAmount = this.calculateNewAmount(coin, now, undefined, true);
    const newExtra = await this.friendsService.findTotalRewards(usersConfigId);

    //update only then new amount changed
    const newCoin = await this.prisma.coin.update({
      where: { usersConfigId },
      data: { updatedAt: now, amount: newAmount, extra: newExtra },
    });

    return await this.setCache(usersConfigId, newCoin);
  }

  /*
   *
   */
  async updateAmount(usersConfigId: number, action: 'add' | 'sub', amount: number): Promise<Coin> {
    const coin = await this.findOneOrCreate(usersConfigId);

    //calculate coin and friends rate(extra field)
    const newAmount = this.calculateNewAmount(
      coin,
      coin.updatedAt, //without adding regular coins
      {
        action,
        amount: amount,
      },
      true
    );

    //update only then new amount changed
    const newCoin = await this.prisma.coin.update({
      where: { usersConfigId },
      data: { amount: newAmount },
    });

    return await this.setCache(usersConfigId, newCoin);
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
  private calculateNewAmount(
    coin: Coin,
    now: Date,
    loot?: { action: 'add' | 'sub'; amount: number },
    force: boolean = false
  ): number | undefined {
    let newAmount: number | undefined = undefined;

    const hours = Math.min(this.generalService.getDifferenceInHours(coin.updatedAt, now), this.coinMaxTimeConstraint);
    if (hours < this.coinMinTimeConstraint && !loot && !force) return newAmount;

    newAmount = coin.amount + hours * (coin.rate + coin.extra);
    if (loot) {
      if (loot.action === 'add') {
        newAmount += loot.amount;
      } else {
        newAmount = Math.max(newAmount - loot.amount, 0);
      }
    }

    return newAmount;
  }
}
