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
  async findByUserId(user: IUserPayload): Promise<UserConfigIncluded | null> {
    //cache section
    const cache = await this.cacheManager.get<UserConfigIncluded>('uc-' + user.username);
    if (cache) return cache;

    //get user config and cache it
    const tmp = await this.prisma.userConfig.findFirst({
      where: { usersId: user.id },
      include: { notification: true, score: true },
    });
    if (tmp) {
      const config = {
        id: tmp.id,
        prefix: tmp.prefix,
        name: tmp.name,
        image: tmp.image,
        level: tmp.level,
        progress: tmp.progress,
        lang: tmp.lang,
        color: tmp.color,
        happiness: tmp.happiness,
        conquered: tmp.conquered,
        notificationCount: tmp.notification?.count || 0,
        scores: { rank: tmp.score?.rank || 0, attack: tmp.score?.attack || 0, defense: tmp.score?.defense || 0 },
      };

      await this.cacheManager.set('uc-' + user.username, config, this.cacheTTL);
      return config;
    }
    return null;
  }

  /**
   * without cache
   */
  async findByUserConfigId(id: number): Promise<UserConfig | null> {
    return this.prisma.userConfig.findUnique({ where: { id } });
  }

  /**
   *
   */
  async create(user: IUserPayload, createDto: CreateUserConfigDto): Promise<UserConfigIncluded> {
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
        notificationCount: notification.count,
        scores: { rank: score.rank, attack: score.attack, defense: score.defense },
      } as UserConfigIncluded;
    });

    // Cache the created user config with relations
    await this.cacheManager.set('uc-' + user.username, config, this.cacheTTL);

    return config;
  }

  /**
   *
   */
  async update(user: IUserPayload, updateDto: UpdateUserConfigDto): Promise<UserConfigIncluded> {
    //update new config and add to cache
    const tmp = await this.prisma.userConfig.update({
      where: { id: user.configId, usersId: user.id },
      data: updateDto,
      include: { notification: true, score: true },
    });
    const newConfig = {
      id: tmp.id,
      prefix: tmp.prefix,
      name: tmp.name,
      image: tmp.image,
      level: tmp.level,
      progress: tmp.progress,
      lang: tmp.lang,
      color: tmp.color,
      happiness: tmp.happiness,
      conquered: tmp.conquered,
      notificationCount: tmp.notification?.count || 0,
      scores: { rank: tmp.score?.rank || 0, attack: tmp.score?.attack || 0, defense: tmp.score?.defense || 0 },
    };
    await this.cacheManager.set('uc-' + user.username, newConfig, this.cacheTTL);

    return newConfig;
  }

  /**
   *
   */
  async levelProgress(user: IUserPayload, progress: number): Promise<UserConfigIncluded | null> {
    const found = await this.findByUserId(user);
    if (!found) return null;

    //update new config and add to cache
    const tmp = await this.prisma.userConfig.update({
      where: { id: found.id, usersId: user.id },
      data: {
        level: found.progress + progress > 100 ? { increment: 1 } : undefined,
        progress: found.progress + (progress % 100),
      },
      include: { notification: true, score: true },
    });
    const newConfig = {
      id: tmp.id,
      prefix: tmp.prefix,
      name: tmp.name,
      image: tmp.image,
      level: tmp.level,
      progress: tmp.progress,
      lang: tmp.lang,
      color: tmp.color,
      happiness: tmp.happiness,
      conquered: tmp.conquered,
      notificationCount: tmp.notification?.count || 0,
      scores: { rank: tmp.score?.rank || 0, attack: tmp.score?.attack || 0, defense: tmp.score?.defense || 0 },
    };
    await this.cacheManager.set('uc-' + user.username, newConfig, this.cacheTTL);

    return newConfig;
  }

  /**
   *
   */
  async updateConqueredNum(user: IUserPayload, action: 'add' | 'sub'): Promise<UserConfigIncluded | null> {
    const found = await this.findByUserId(user);
    if (!found) return null;

    //update new config and add to cache
    const tmp = await this.prisma.userConfig.update({
      where: { id: found.id, usersId: user.id },
      data: { conquered: action === 'add' ? { increment: 1 } : { decrement: 1 } },
      include: { notification: true, score: true },
    });
    const newConfig = {
      id: tmp.id,
      prefix: tmp.prefix,
      name: tmp.name,
      image: tmp.image,
      level: tmp.level,
      progress: tmp.progress,
      lang: tmp.lang,
      color: tmp.color,
      happiness: tmp.happiness,
      conquered: tmp.conquered,
      notificationCount: tmp.notification?.count || 0,
      scores: { rank: tmp.score?.rank || 0, attack: tmp.score?.attack || 0, defense: tmp.score?.defense || 0 },
    };
    await this.cacheManager.set('uc-' + user.username, newConfig, this.cacheTTL);

    return newConfig;
  }

  /**
   *
   */
  async updateHappiness(user: IUserPayload, configId: number, happiness: number): Promise<UserConfigIncluded | null> {
    const found = await this.findByUserId(user);
    if (!found) return null;

    const tmp = await this.prisma.userConfig.update({
      where: { id: configId, usersId: user.id },
      data: { happiness: { increment: happiness } },
      include: { notification: true, score: true },
    });

    const newConfig = {
      id: tmp.id,
      prefix: tmp.prefix,
      name: tmp.name,
      image: tmp.image,
      level: tmp.level,
      progress: tmp.progress,
      lang: tmp.lang,
      color: tmp.color,
      happiness: tmp.happiness,
      conquered: tmp.conquered,
      notificationCount: tmp.notification?.count || 0,
      scores: { rank: tmp.score?.rank || 0, attack: tmp.score?.attack || 0, defense: tmp.score?.defense || 0 },
    };

    await this.cacheManager.set('uc-' + user.username, newConfig, this.cacheTTL);

    return newConfig;
  }
}
