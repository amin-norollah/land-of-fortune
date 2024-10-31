import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/shared/services/prisma.service';
import { CreateUserDto, UserWithAuthToken } from './dtos/user.dto';
import { UserSecret, User } from '@prisma/client';
import { ConfigService } from '@nestjs/config';
import { CustomCacheManagerService } from '../cache/cachManager.service';

@Injectable()
export class UsersService {
  readonly cacheTTL: number = 30000;

  constructor(
    private prisma: PrismaService,
    private readonly cacheManager: CustomCacheManagerService,
    private readonly configService: ConfigService
  ) {
    this.cacheTTL = +(this.configService.get<string>('USER_CACHE_TTL') ?? 30000);
  }

  /**
   *  Find a user by their ID
   */
  findById(id: string): Promise<UserWithAuthToken | null> {
    return this.prisma.user.findUnique({ where: { id }, include: { secret: true, userConfig: true } });
  }

  /**
   * Find a user by their Telegram ID, utilizing caching
   */
  async findByTelegramId(telId: string): Promise<UserWithAuthToken | null> {
    //cache section
    const cacheKey = `tid-${telId}`;
    const cache = await this.cacheManager.get<UserWithAuthToken>(cacheKey);
    if (cache) return cache;

    const user = await this.prisma.user.findFirst({ where: { telId }, include: { secret: true, userConfig: true } });

    if (user) await this.cacheManager.set(cacheKey, user, this.cacheTTL);
    return user;
  }

  /**
   * Check if a user by their Telegram ID exist
   */
  async checkExistByTelegramId(telId: string): Promise<boolean> {
    //cache section
    const cacheKey = `tid-${telId}`;
    const cache = await this.cacheManager.get<UserWithAuthToken>(cacheKey);
    if (cache) return true;

    const user = await this.prisma.user.findFirst({ where: { telId }, include: { secret: true, userConfig: true } });

    if (user) await this.cacheManager.set(cacheKey, user, this.cacheTTL);
    return user !== null;
  }

  /**
   * Create a new user
   */
  create(createUserDto: CreateUserDto): Promise<User> {
    return this.prisma.user.create({ data: createUserDto });
  }

  /**
   * Update premium
   */
  changePremium(userId: string, value: boolean): Promise<User> {
    return this.prisma.user.update({ where: { id: userId }, data: { telPremium: value } });
  }

  /**
   * Block a user by their ID
   */
  async block(userId: string): Promise<void> {
    await this.prisma.user.update({ where: { id: userId }, data: { status: false } });
  }

  /**
   * Unblock a user by their ID
   */
  async unblock(userId: string): Promise<void> {
    await this.prisma.user.update({ where: { id: userId }, data: { status: true } });
  }

  /**
   * Upsert a refresh token for a user
   * @param usersId - The ID of the user
   * @param authToken - The refresh token to upsert
   * @param expiresAt - The expiration date of the refresh token
   * @returns The user secret containing the refresh token
   */
  upsertRefreshToken(usersId: string, authToken: string, expiresAt: Date): Promise<UserSecret> {
    return this.prisma.userSecret.upsert({
      where: { usersId },
      create: { usersId, authToken, expiresAt },
      update: { authToken, expiresAt },
    });
  }
}
