import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/shared/services/prisma.service';
import { UserConfig } from '@prisma/client';
import { CreateUserConfigDto, UpdateUserConfigDto, UserConfigIncluded } from './dtos/userConfig.dto';

import { ConfigService } from '@nestjs/config';
import { IUserPayload } from 'src/shared/decorators/user-payload.decorator';
import { CustomCacheManagerService } from '../cache/cachManager.service';

@Injectable()
export class UsersConfigService {
  readonly cacheTTL: number = 30000;

  constructor(
    private prisma: PrismaService,
    public readonly cacheManager: CustomCacheManagerService,
    private readonly configService: ConfigService
  ) {
    this.cacheTTL = +(configService.get<string>('USER_CACHE_TTL') ?? 30000);
  }

  /**
   *
   */
  async findOne(
    options: { userId?: string; userConfigId?: number },
    firstCache = true
  ): Promise<UserConfigIncluded | null> {
    //cache section
    if (firstCache && options.userConfigId) {
      const cache = await this.cacheManager.get<UserConfigIncluded>('uc-' + options.userConfigId);

      if (cache) return cache;
    }

    //get user config and cache it
    const tmp = await this.prisma.userConfig.findFirst({
      where: { userId: options.userId, id: !options.userId ? options.userConfigId : undefined },
      include: { notification: true, score: true },
    });
    if (tmp) {
      const config = this.convertDbUserConfig(tmp, tmp.score, tmp.notification);

      await this.cacheManager.set('uc-' + config.id, config, this.cacheTTL);
      return config;
    }
    return null;
  }

  /**
   *
   */
  async create(createDto: CreateUserConfigDto): Promise<UserConfigIncluded> {
    const config = await this.prisma.$transaction(async (prisma) => {
      // Create the user config
      const userConfig = await prisma.userConfig.create({ data: { ...createDto } });

      // Create related notification and score records
      const notification = await prisma.userNotification.create({
        data: {
          count: 0,
          usersConfigId: userConfig.id,
        },
      });

      const score = await prisma.score.create({
        data: {
          rank: 100000,
          attack: 0,
          defense: 0,
          count: 0,
          usersConfigId: userConfig.id,
        },
      });

      return this.convertDbUserConfig(userConfig, score, notification);
    });

    // Cache the created user config with relations
    await this.cacheManager.set('uc-' + config.id, config, this.cacheTTL);

    return config;
  }

  /**
   *
   */
  async update(user: IUserPayload, updateDto: UpdateUserConfigDto): Promise<UserConfigIncluded> {
    //update new config and add to cache
    const tmp = await this.prisma.userConfig.update({
      where: { id: user.configId, userId: user.id },
      data: updateDto,
      include: { notification: true, score: true },
    });
    const newConfig = this.convertDbUserConfig(tmp, tmp.score, tmp.notification);
    await this.cacheManager.set('uc-' + newConfig.id, newConfig, this.cacheTTL);

    return newConfig;
  }

  /**
   *
   */
  async levelProgress(
    identifier: { userId?: string; userConfigId?: number },
    progress: number
  ): Promise<UserConfigIncluded | null> {
    const found = await this.findOne(identifier);
    if (!found) return null;

    // Update new config and add to cache
    const newProgress = found.progress + progress;
    const tmp = await this.prisma.userConfig.update({
      where: { id: found.id },
      data: {
        level: newProgress > 1000 ? { increment: 1 } : undefined,
        progress: newProgress > 1000 ? newProgress - 1000 : newProgress,
      },
      include: { notification: true, score: true },
    });
    const newConfig = this.convertDbUserConfig(tmp, tmp.score, tmp.notification);
    await this.cacheManager.set('uc-' + newConfig.id, newConfig, this.cacheTTL);

    return newConfig;
  }

  /**
   *
   */
  async updateConqueredNum(user: IUserPayload, action: 'add' | 'sub'): Promise<UserConfigIncluded | null> {
    const found = await this.findOne({ userId: user.id });
    if (!found) return null;

    //update new config and add to cache
    const tmp = await this.prisma.userConfig.update({
      where: { id: found.id, userId: user.id },
      data: { conquered: action === 'add' ? { increment: 1 } : { decrement: 1 } },
      include: { notification: true, score: true },
    });
    const newConfig = this.convertDbUserConfig(tmp, tmp.score, tmp.notification);
    await this.cacheManager.set('uc-' + newConfig.id, newConfig, this.cacheTTL);

    return newConfig;
  }

  /**
   *
   */
  async updateLastTryChance(user: IUserPayload): Promise<UserConfigIncluded | null> {
    const found = await this.findOne({ userId: user.id });
    if (!found) return null;

    //update new config and add to cache
    const tmp = await this.prisma.userConfig.update({
      where: { id: found.id, userId: user.id },
      data: { lastTryChance: new Date(Date.now()) },
      include: { notification: true, score: true },
    });
    const newConfig = this.convertDbUserConfig(tmp, tmp.score, tmp.notification);
    await this.cacheManager.set('uc-' + newConfig.id, newConfig, this.cacheTTL);

    return newConfig;
  }

  /**
   *
   */
  async updateHappiness(user: IUserPayload, configId: number, happiness: number): Promise<UserConfigIncluded | null> {
    const found = await this.findOne({ userId: user.id });
    if (!found) return null;

    const tmp = await this.prisma.userConfig.update({
      where: { id: configId, userId: user.id },
      data: { happiness: { increment: happiness } },
      include: { notification: true, score: true },
    });

    const newConfig = this.convertDbUserConfig(tmp, tmp.score, tmp.notification);

    await this.cacheManager.set('uc-' + newConfig.id, newConfig, this.cacheTTL);

    return newConfig;
  }

  /**
   *
   */
  async manageNotification(userConfigId: number, action: 'add' | 'clear'): Promise<Date> {
    const data = await this.prisma.userNotification.update({
      where: { usersConfigId: userConfigId },
      data: { count: action === 'add' ? { increment: 1 } : 0 },
    });

    await this.cacheManager.del('uc-' + userConfigId);
    return data.lastCheck;
  }

  /**
   *
   * @param userConfig
   * @param score
   * @param notification
   */
  private convertDbUserConfig(userConfig: any, score: any, notification: any): UserConfigIncluded {
    return {
      id: userConfig.id,
      prefix: userConfig.prefix,
      name: userConfig.name,
      image: userConfig.image,
      level: userConfig.level,
      progress: userConfig.progress,
      lang: userConfig.lang,
      color: userConfig.color,
      happiness: userConfig.happiness,
      conquered: userConfig.conquered,
      lastTryChance: userConfig.lastTryChance,
      notification: {
        count: notification.count,
        lastCheck: notification.lastCheck,
      },
      scores: { rank: score.rank, attack: score.attack, defense: score.defense },
    } as UserConfigIncluded;
  }
}
