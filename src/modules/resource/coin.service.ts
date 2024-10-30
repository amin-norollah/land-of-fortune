import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from 'src/shared/services/prisma.service';

import { Coin } from '@prisma/client';
import { GeneralService } from 'src/shared/services/general.service';
import { FriendsService } from '../friends/friends.service';
import { CreateCoinDto } from './dtos/coin.dto';
import { CustomCacheManagerService } from '../cache/cachManager.service';

@Injectable()
export class CoinService {
  readonly cacheTTL: number = 30000;
  coinMaxTimeConstraint = 12;
  coinMinTimeConstraint = 0.1;

  constructor(
    private prisma: PrismaService,
    private readonly cacheManager: CustomCacheManagerService,
    private readonly configService: ConfigService,
    private readonly generalService: GeneralService,
    private readonly friendsService: FriendsService
  ) {
    this.cacheTTL = +(configService.get<string>('RESOURCE_CACHE_TTL') ?? 30000);
    this.coinMaxTimeConstraint = +(configService.get<string>('RESOURCE_COIN_MAX_TIME_CONSTRAINT') ?? 12);
    this.coinMinTimeConstraint = +(configService.get<string>('RESOURCE_COIN_MIN_TIME_CONSTRAINT') ?? 0.1);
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
  private create(usersConfigId: number): Promise<Coin> {
    const createDto: CreateCoinDto = {
      amount: 2000,
      rate: 50,
      extra: 0,
      updatedAt: new Date(Date.now()),
      usersConfigId: usersConfigId,
    };
    return this.prisma.coin.create({
      data: createDto,
    });
  }

  /**
   *
   */
  async updateRates(usersConfigId: number, giftRate: number): Promise<Coin | null> {
    const now = new Date(Date.now());

    const coin = await this.findOneOrCreate(usersConfigId);
    if (!coin) return null;

    //calculate coin and friends rate(extra field)
    const newAmount = this.calculateNewAmount(coin, now, undefined, true);
    const newExtra = await this.friendsService.findTotalRewards(usersConfigId);

    //update only then new amount changed
    const newCoin = await this.prisma.coin.update({
      where: { usersConfigId },
      data: {
        updatedAt: now,
        amount: newAmount,
        rate: giftRate > 0 ? { increment: giftRate } : undefined,
        extra: newExtra,
      },
    });

    return await this.setCache(usersConfigId, newCoin);
  }

  /**
   *
   */
  async updateExtra(usersConfigId: number, extra?: number): Promise<Coin | null> {
    const coin = await this.findOneOrCreate(usersConfigId);
    if (!coin) return null;

    //update only then new amount changed
    const newCoin = await this.prisma.coin.update({
      where: { usersConfigId },
      data: {
        extra: extra,
      },
    });

    return await this.setCache(usersConfigId, newCoin);
  }

  /*
   *
   */
  async claimCoins(usersConfigId: number): Promise<{ coin: Coin | null; reward: number }> {
    const now = new Date(Date.now());

    const coin = await this.findOneOrCreate(usersConfigId);
    if (!coin) return { coin: null, reward: 0 };

    //calculate coin and friends rate(extra field)
    const newAmount = this.calculateNewAmount(coin, now, undefined, false);
    const newExtra = await this.friendsService.findTotalRewards(usersConfigId);
    const reward = newAmount ? newAmount - coin.amount : 0;

    //update only then new amount changed
    const newCoin = await this.prisma.coin.update({
      where: { usersConfigId },
      data: { updatedAt: now, amount: newAmount, extra: newExtra },
    });

    return { coin: await this.setCache(usersConfigId, newCoin), reward: reward };
  }

  /*
   *
   */
  async updateAmount(usersConfigId: number, action: 'add' | 'sub', amount: number): Promise<Coin | null> {
    const coin = await this.findOneOrCreate(usersConfigId);
    if (!coin) return null;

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
    force = false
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
