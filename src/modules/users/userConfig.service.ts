import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/shared/services/prisma.service';
import { UserConfig } from '@prisma/client';
import { CreateUserConfigDto, UpdateUserConfigDto } from './dtos/userConfig.dto';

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
  async findByUserId(user: IUserPayload): Promise<UserConfig | null> {
    //cache section
    const cache = await this.cacheManager.get<UserConfig>('uc-' + user.username);
    if (cache) return cache;

    //get user config and cache it
    const config = await this.prisma.userConfig.findFirst({ where: { usersId: user.id } });
    await this.cacheManager.set('uc-' + user.username, config, this.cacheTTL);
    return config;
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
  async create(user: IUserPayload, createDto: CreateUserConfigDto): Promise<UserConfig> {
    const config = await this.prisma.userConfig.create({ data: createDto });
    await this.cacheManager.set('uc-' + user.username, config, this.cacheTTL);
    return config;
  }

  /**
   *
   */
  async update(user: IUserPayload, updateDto: UpdateUserConfigDto): Promise<UserConfig> {
    //update new config and add to cache
    const newConfig = await this.prisma.userConfig.update({
      where: { id: user.configId, usersId: user.id },
      data: updateDto,
    });
    await this.cacheManager.set('uc-' + user.username, newConfig, this.cacheTTL);

    return newConfig;
  }

  /**
   *
   */
  async levelProgress(user: IUserPayload, progress: number): Promise<UserConfig | null> {
    const found = await this.findByUserId(user);
    if (!found) return null;

    //update new config and add to cache
    const newConfig = await this.prisma.userConfig.update({
      where: { id: found.id, usersId: user.id },
      data: {
        level: found.progress + progress > 100 ? { increment: 1 } : undefined,
        progress: found.progress + (progress % 100),
      },
    });
    await this.cacheManager.set('uc-' + user.username, newConfig, this.cacheTTL);

    return newConfig;
  }

  /**
   *
   */
  async updateConqueredNum(user: IUserPayload, action: 'add' | 'sub'): Promise<UserConfig | null> {
    const found = await this.findByUserId(user);
    if (!found) return null;

    //update new config and add to cache
    const newConfig = await this.prisma.userConfig.update({
      where: { id: found.id, usersId: user.id },
      data: { conquered: action === 'add' ? { increment: 1 } : { decrement: 1 } },
    });
    await this.cacheManager.set('uc-' + user.username, newConfig, this.cacheTTL);

    return newConfig;
  }

  /**
   *
   */
  async updateHappiness(user: IUserPayload, configId: number, happiness: number): Promise<UserConfig> {
    //remove if it is stored in the cache
    await this.cacheManager.del('uc-' + user.username);

    return this.prisma.userConfig.update({
      where: { id: configId, usersId: user.id },
      data: { happiness: { increment: happiness } },
    });
  }
}
