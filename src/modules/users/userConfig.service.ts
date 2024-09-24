import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from 'src/shared/services/prisma.service';
import { UsersConfig } from '@prisma/client';
import { CreateUserConfigDto, UpdateUserConfigDto } from './dtos/userConfig.dto';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import { ConfigService } from 'src/shared/services/config.service';
import { IUserPayload } from 'src/shared/decorators/user-payload.decorator';

@Injectable()
export class UsersConfigService {
  cacheTTL: number = 30000;

  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private readonly configService: ConfigService
  ) {
    this.cacheTTL = +configService.get<string>('USER_CACHE_TTL');
  }

  /**
   *
   */
  async findByUserId(user: IUserPayload): Promise<UsersConfig | null> {
    //cache section
    const cache = await this.cacheManager.get<UsersConfig>('uc-' + user.username);
    if (cache) return cache;

    //get user config and cache it
    const config = await this.prisma.usersConfig.findFirst({ where: { usersId: user.id } });
    await this.cacheManager.set('uc-' + user.username, config, this.cacheTTL);
    return config;
  }

  /**
   * without cache
   */
  async findByUserConfigId(id: number): Promise<UsersConfig | null> {
    return this.prisma.usersConfig.findUnique({ where: { id } });
  }

  /**
   *
   */
  async create(user: IUserPayload, createDto: CreateUserConfigDto): Promise<UsersConfig> {
    const config = await this.prisma.usersConfig.create({ data: createDto });
    await this.cacheManager.set('uc-' + user.username, config, this.cacheTTL);
    return config;
  }

  /**
   *
   */
  async update(user: IUserPayload, updateDto: UpdateUserConfigDto): Promise<UsersConfig> {
    //update new config and add to cache
    const newConfig = await this.prisma.usersConfig.update({
      where: { id: user.configId, usersId: user.id },
      data: updateDto,
    });
    await this.cacheManager.set('uc-' + user.username, newConfig, this.cacheTTL);

    return newConfig;
  }

  /**
   *
   */
  async levelProgress(user: IUserPayload, progress: number): Promise<UsersConfig> {
    const found = await this.findByUserId(user);

    //update new config and add to cache
    const newConfig = await this.prisma.usersConfig.update({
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
  async updateConqueredNum(user: IUserPayload, action: 'add' | 'sub'): Promise<UsersConfig> {
    const found = await this.findByUserId(user);

    //update new config and add to cache
    const newConfig = await this.prisma.usersConfig.update({
      where: { id: found.id, usersId: user.id },
      data: { conquered: action === 'add' ? { increment: 1 } : { decrement: 1 } },
    });
    await this.cacheManager.set('uc-' + user.username, newConfig, this.cacheTTL);

    return newConfig;
  }

  /**
   *
   */
  async updateHappiness(user: IUserPayload, configId: number, happiness: number): Promise<UsersConfig> {
    //remove if it is stored in the cache
    await this.cacheManager.del('uc-' + user.username);

    return this.prisma.usersConfig.update({
      where: { id: configId, usersId: user.id },
      data: { happiness: { increment: happiness } },
    });
  }
}
