import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/shared/services/prisma.service';
import { CreateUserDto, UserWithAuthToken } from './dtos/user.dto';
import { UserSecret, User, Prisma, UserTelegram, SignupSourceType } from '@prisma/client';
import { ConfigService } from '@nestjs/config';
import { CustomCacheManagerService } from '../cache/cachManager.service';
import * as bcrypt from 'bcrypt';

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
  async findById(id: string, firstCache: boolean = true): Promise<UserWithAuthToken | null> {
    //define cache key
    const cacheKey = `user-${id}`;

    //first check cache
    if (firstCache) {
      const cachedUser = await this.cacheManager.get<UserWithAuthToken>(cacheKey);

      if (cachedUser) {
        return cachedUser;
      }
    }

    const user = await this.prisma.user.findUnique({
      where: { id },
      include: { secret: true, userConfig: true, userTelegram: true },
    });

    //cache the result if user is found
    if (user && user.userConfig) {
      await this.cacheManager.set(cacheKey, user, this.cacheTTL);
    }
    return user;
  }

  /**
   * Find a user by their Telegram ID, using caching
   */
  async findByTelegramId(telId: string): Promise<UserWithAuthToken | null> {
    //query database if cache miss
    const userTelegram = await this.prisma.userTelegram.findFirst({ where: { telId } });
    if (!userTelegram) return null;

    return this.findById(userTelegram.userId);
  }
  /**
   * Find a user by their Telegram ID, using caching
   */
  async findByEmail(email: string, needToCache = true): Promise<UserWithAuthToken | null> {
    const user = await this.prisma.user.findFirst({ where: { email }, include: { secret: true, userConfig: true } });

    if (user && needToCache) {
      await this.cacheManager.set(`user-${user.id}`, user, this.cacheTTL);
    }
    return user;
  }

  /**
   * Check if a user by their Telegram ID exist
   */
  async checkExistByTelegramId(telId: string): Promise<boolean> {
    //cache section
    const user = await this.findByTelegramId(telId);
    return user !== null;
  }

  /**
   * Create a new user
   */
  async create(dto: CreateUserDto): Promise<User> {
    const hashedPassword = dto.password ? await bcrypt.hash(dto.password, 12) : undefined;

    return this.prisma.user.create({
      data: {
        type: dto.sourceType,
        status: true,
        verify: dto.verifyEmail ?? false,
        email: dto.email,
        password: hashedPassword,
        userTelegram: dto.telId
          ? {
              create: {
                telId: dto.telId,
                telPremium: dto.telPremium,
                username: dto.username,
              } as Prisma.UserTelegramCreateInput,
            }
          : undefined,
      },
    });
  }

  /**
   * Change password
   */
  async changePassword(userId: string, password: string): Promise<void> {
    const hashedPassword = await bcrypt.hash(password, 12);
    await this.prisma.user.update({ where: { id: userId }, data: { password: hashedPassword } });
  }

  /**
   * Change password
   */
  async addEmail(userId: string, email: string): Promise<void> {
    await this.prisma.user.update({ where: { id: userId }, data: { email } });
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
   * Verify email
   */
  async verifyEmail(userId: string): Promise<void> {
    await this.prisma.user.update({ where: { id: userId }, data: { verify: true } });
  }

  /**
   * Update premium
   */
  changePremium(userId: string, value: boolean): Promise<UserTelegram> {
    return this.prisma.userTelegram.update({ where: { userId: userId }, data: { telPremium: value } });
  }

  /**
   * Upsert a refresh token for a user
   * @param userId - The ID of the user
   * @param authToken - The refresh token to upsert
   * @param expiresAt - The expiration date of the refresh token
   * @returns The user secret containing the refresh token
   */
  upsertRefreshToken(userId: string, authToken: string, expiresAt: Date): Promise<UserSecret> {
    return this.prisma.userSecret.upsert({
      where: { userId },
      create: { userId, authToken, expiresAt },
      update: { authToken, expiresAt },
    });
  }
}
