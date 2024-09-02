import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from 'src/shared/services/prisma.service';
import { CreateUserDto } from './dtos/user.dto';
import { Users } from '@prisma/client';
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
    this.cacheTTL = +configService.get<string>('USER_CACHE_TTL');
  }

  async findById(id: string): Promise<Users | null> {
    return this.prisma.users.findUnique({ where: { id } });
  }

  async findByTelegramId(telegramId: bigint): Promise<Users | null> {
    //cache section
    const cacheKey = `tid-${telegramId}`;
    const cache = await this.cacheManager.get(cacheKey);
    if (cache) return cache as Users;

    const user = await this.prisma.users.findFirst({ where: { telegramId } });
    await this.cacheManager.set(cacheKey, user, this.cacheTTL);
    return user;
  }

  async create(createUserDto: CreateUserDto): Promise<Users> {
    return this.prisma.users.create({ data: createUserDto });
  }

  async block(userId: string): Promise<void> {
    await this.prisma.users.update({ where: { id: userId }, data: { status: false } });
  }

  async unblock(userId: string): Promise<void> {
    await this.prisma.users.update({ where: { id: userId }, data: { status: true } });
  }
}
