import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from 'src/shared/services/config.service';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import { PrismaService } from 'src/shared/services/prisma.service';
import { IUserPayload } from 'src/shared/decorators/user-payload.decorator';
import { VillageAttacks } from '@prisma/client';
import { BodyVillageAttackPeopleDto, CreateVillageAttackDto, VillageAttackWithPeople } from './dtos/villageAttack.dto';

@Injectable()
export class VillageAttackService {
  cacheTTL: number = 30000;

  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private readonly configService: ConfigService
  ) {
    this.cacheTTL = +configService.get<string>('VILLAGE_ATTACK_CACHE_TTL');
  }

  /**
   * find village attack
   */
  async findOne(vilAttackId: number): Promise<any> {
    return await this.prisma.villageAttacks.findFirst({
      where: {
        id: vilAttackId,
      },
      include: {
        villagePeopleAttack: {
          include: {
            people: true,
          },
        },
      },
    });
  }

  /**
   *
   */
  async findSrcAttacks(user: IUserPayload, vilId: number): Promise<any[]> {
    //cache section
    const cache = await this.cacheManager.get('vil-at-src-' + user.username);
    if (cache) return cache as VillageAttackWithPeople[];

    //find all village attacks
    const attacks = await this.prisma.villageAttacks.findMany({
      where: {
        srcVillageId: vilId,
      },
      include: {
        villagePeopleAttack: {
          include: {
            people: true,
          },
        },
      },
    });

    await this.cacheManager.set('vil-at-src-' + user.username, attacks, this.cacheTTL);
    return attacks;
  }

  /**
   *
   */
  async findDesAttacks(user: IUserPayload, vilId: number): Promise<VillageAttacks[]> {
    //cache section
    const cache = await this.cacheManager.get('vil-at-des-' + user.username);
    if (cache) return cache as VillageAttacks[];

    //find all village attacks
    const attacks = await this.prisma.villageAttacks.findMany({
      where: { destVillageId: vilId },
    });
    await this.cacheManager.set('vil-at-des-' + user.username, attacks, this.cacheTTL);
    return attacks;
  }

  /**
   *
   */
  async create(
    user: IUserPayload,
    createDto: CreateVillageAttackDto,
    agents: BodyVillageAttackPeopleDto[]
  ): Promise<VillageAttacks> {
    await this.cacheManager.del(`vil-at-src${user.username}`);

    //create the village attack
    const attack = await this.prisma.villageAttacks.create({ data: createDto });

    //create the associated village people attacks
    const villagePeopleAttacks = agents.map((agent) => ({
      num: agent.num,
      peopleId: agent.peopleId,
      villageAttackId: attack.id,
    }));
    await this.prisma.villagePeopleAttack.createMany({ data: villagePeopleAttacks });

    return attack;
  }

  /*
   *
   */
  async update(
    vilAttackId: number,
    update: {
      report?: string;
      claim?: boolean;
    }
  ): Promise<VillageAttacks> {
    return this.prisma.villageAttacks.update({
      where: { id: vilAttackId },
      data: { report: update.report, claim: update.claim },
    });
  }
}
