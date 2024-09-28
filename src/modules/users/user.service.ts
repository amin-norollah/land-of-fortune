import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from 'src/shared/services/prisma.service';
import { CreateUserDto, UserWithAuthToken } from './dtos/user.dto';
import { UserSecret, User } from '@prisma/client';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import { ConfigService } from 'src/shared/services/config.service';

@Injectable()
export class UsersService {
  cacheTTL: number = 30000;

  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private readonly configService: ConfigService
  ) {
    this.cacheTTL = +this.configService.get<string>('USER_CACHE_TTL');
  }

  /**
   *  Find a user by their ID
   */
  async findById(id: string): Promise<UserWithAuthToken | null> {
    return this.prisma.user.findUnique({ where: { id }, include: { secret: true } });
  }

  /**
   * Find a user by their Telegram ID, utilizing caching
   */
  async findByTelegramId(telegramId: bigint): Promise<UserWithAuthToken | null> {
    //cache section
    const cacheKey = `tid-${telegramId}`;
    const cache = await this.cacheManager.get<UserWithAuthToken>(cacheKey);
    if (cache) return cache;

    const user = await this.prisma.user.findFirst({ where: { telegramId }, include: { secret: true } });
    await this.cacheManager.set(cacheKey, user, this.cacheTTL);
    return user;
  }

  /**
   * Create a new user
   */
  async create(createUserDto: CreateUserDto): Promise<User> {
    return this.prisma.user.create({ data: createUserDto });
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
  async upsertRefreshToken(usersId: string, authToken: string, expiresAt: Date): Promise<UserSecret> {
    return this.prisma.userSecret.upsert({
      where: { usersId },
      create: { usersId, authToken, expiresAt },
      update: { authToken, expiresAt },
    });
  }
}
