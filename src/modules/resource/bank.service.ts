import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from 'src/shared/services/prisma.service';

import { Bank } from '@prisma/client';
import { CustomCacheManagerService } from '../cache/cachManager.service';

@Injectable()
export class BankService {
  readonly cacheTTL: number = 30000;
  coinMaxTimeConstraint = 12;
  coinMinTimeConstraint = 0.1;

  constructor(
    private prisma: PrismaService,
    private readonly cacheManager: CustomCacheManagerService,
    private readonly configService: ConfigService
  ) {
    this.cacheTTL = +(configService.get<string>('RESOURCE_CACHE_TTL') ?? 30000);
    this.coinMaxTimeConstraint = +(configService.get<string>('RESOURCE_COIN_MAX_TIME_CONSTRAINT') ?? 12);
    this.coinMinTimeConstraint = +(configService.get<string>('RESOURCE_COIN_MIN_TIME_CONSTRAINT') ?? 0.1);
  }

  /**
   *
   */
  async findOne(usersConfigId: number): Promise<Bank | null> {
    //cache section
    const cache = await this.cacheManager.get<Bank>(`bank-${usersConfigId}`);
    if (cache) return cache;

    //get from db
    let bank = await this.prisma.bank.findFirst({ where: { usersConfigId } });

    //set to cache and retrieve coin data
    if (bank) {
      await this.cacheManager.set(`bank-${usersConfigId}`, bank, this.cacheTTL);
    }
    return bank;
  }

  /**
   *
   */
  create(usersConfigId: number): Promise<Bank> {
    return this.prisma.bank.create({
      data: {
        amount: 0,
        max: 1000,
        usersConfigId: usersConfigId,
      },
    });
  }

  /**
   *
   */
  async upgrade(usersConfigId: number, max: number): Promise<Bank | null> {
    const bank = await this.findOne(usersConfigId);
    if (!bank) return null;

    //update only then new amount changed
    if (max > bank.max) {
      const newBank = await this.prisma.bank.update({
        where: { usersConfigId },
        data: {
          max,
        },
      });
      await this.cacheManager.set(`bank-${usersConfigId}`, newBank, this.cacheTTL);
      return newBank;
    }
    return bank;
  }

  /**
   *
   */
  async manage(usersConfigId: number, action: 'add' | 'sub', value: number): Promise<Bank | null> {
    const bank = await this.findOne(usersConfigId);
    if (!bank) return null;

    //update only then new amount changed
    const newBank = await this.prisma.bank.update({
      where: { usersConfigId },
      data: {
        amount: action === 'add' ? { increment: value } : { decrement: value },
      },
    });
    await this.cacheManager.set(`bank-${usersConfigId}`, newBank, this.cacheTTL);
    return newBank;
  }
}
