import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { PrismaService } from 'src/shared/services/prisma.service';
import { IUserPayload } from 'src/shared/decorators/user-payload.decorator';
import { AttackWithPeople, BodyAttackPeopleDto, CreateAttackDto } from './models/attack.dto';
import { Attacks } from '@prisma/client';
import { IMapAddress } from '../map/models/mapAddress.model';
import { MapCoordinate } from '../map/models/map.model';
import { CustomCacheManagerService } from '../cache/cachManager.service';

@Injectable()
export class AttackService {
  readonly cacheTTL: number;

  constructor(
    private prisma: PrismaService,
    private readonly cacheManager: CustomCacheManagerService,
    private readonly configService: ConfigService
  ) {
    this.cacheTTL = +(configService.get<string>('ATTACK_CACHE_TTL') ?? 30000);
  }

  /**
   * find village attack
   */
  async findOne(vilAttackId: number): Promise<AttackWithPeople | null> {
    const attack = await this.prisma.attacks.findFirst({
      where: {
        id: vilAttackId,
      },
      include: {
        attackPeople: {
          include: {
            people: true,
          },
        },
      },
    });
    if (attack)
      return {
        id: attack.id,
        type: attack.type,
        finishedAt: attack.finishedAt,
        createAt: attack.createAt,
        members: attack.members,
        srcVillageId: attack.srcVillageId,
        destVillageId: attack.destVillageId,
        srcUserConfigId: attack.srcUserConfigId,
        desUserConfigId: attack.desUserConfigId,
        attackPeople: attack.attackPeople,
        srcAddress: JSON.parse(attack.srcAddress),
        desAddress: JSON.parse(attack.desAddress),
      } as AttackWithPeople;
    else return null;
  }

  /**
   *
   */
  async findSrcAttacks(userConfigId: number): Promise<AttackWithPeople[]> {
    //cache section
    let attacks = await this.cacheManager.get<AttackWithPeople[]>(`attack-src-${userConfigId}`);
    if (attacks) return attacks;

    //find all village attacks
    attacks = (
      await this.prisma.attacks.findMany({
        where: {
          srcUserConfigId: userConfigId,
        },
        include: {
          attackPeople: {
            include: {
              people: true,
            },
          },
        },
      })
    ).map(
      (x) =>
        ({
          id: x.id,
          type: x.type,
          finishedAt: x.finishedAt,
          createAt: x.createAt,
          members: x.members,
          srcVillageId: x.srcVillageId,
          destVillageId: x.destVillageId,
          srcUserConfigId: x.srcUserConfigId,
          desUserConfigId: x.desUserConfigId,
          attackPeople: x.attackPeople,
          srcAddress: JSON.parse(x.srcAddress),
          desAddress: JSON.parse(x.desAddress),
        }) as AttackWithPeople
    );

    await this.cacheManager.set(`attack-src-${userConfigId}`, attacks, this.cacheTTL);
    return attacks;
  }

  /**
   *
   */
  async findDesAttacks(userConfigId: number): Promise<Attacks[]> {
    //cache section
    let attacks = await this.cacheManager.get<Attacks[]>(`attack-des-${userConfigId}`);
    if (attacks) return attacks;

    //find all village attacks
    attacks = await this.prisma.attacks.findMany({
      where: { desUserConfigId: userConfigId },
    });
    await this.cacheManager.set(`attack-des-${userConfigId}`, attacks, this.cacheTTL);
    return attacks;
  }

  /**
   *
   */
  async create(
    userConfigId: number,
    createDto: CreateAttackDto,
    agents: BodyAttackPeopleDto[],
    isAI = false
  ): Promise<Attacks> {
    if (!isAI) {
      await this.cacheManager.del(`attack-src-${userConfigId}`);
    }

    //create the village attack
    const attack = await this.prisma.attacks.create({
      data: {
        ...createDto,
        srcAddress: JSON.stringify(createDto.srcAddress),
        desAddress: JSON.stringify(createDto.desAddress),
      },
    });

    //create the associated village people attacks
    const attackPeople = agents.map((agent) => ({
      num: agent.num,
      peopleId: agent.peopleId,
      villageAttackId: attack.id,
    }));
    await this.prisma.attackPeople.createMany({ data: attackPeople });

    return attack;
  }

  /*
   *
   */
  async remove(srcUserConfigId: number, destUserConfigId: number, vilAttackId: number): Promise<void> {
    await this.cacheManager.del(`attack-src-${srcUserConfigId}`);
    await this.cacheManager.del(`attack-des-${destUserConfigId}`);

    try {
      await this.prisma.attackPeople.deleteMany({
        where: { villageAttackId: vilAttackId },
      });

      await this.prisma.attacks.delete({
        where: { id: vilAttackId },
      });
    } catch {
      console.log('Error: attack is not found to remove!');
    }
  }

  /**
   *
   */
  readonly tileTimePass = 5 * 60;
  calcAttackTimeSpan(src: IMapAddress, des: IMapAddress) {
    let time = 0;
    //when user attack another continent
    if (src.mapId !== des.mapId) {
      time = 24 * 3600;
    }

    //calculate time to pass each block
    const srcBlockCoordinate = new MapCoordinate(src.blockCo);
    const desBlockCoordinate = new MapCoordinate(des.blockCo);
    const xDiff = Math.abs(srcBlockCoordinate.x - desBlockCoordinate.x);
    const yDiff = Math.abs(srcBlockCoordinate.y - desBlockCoordinate.y);
    if (xDiff > 1) time += xDiff * 6 * this.tileTimePass;
    if (yDiff > 1) time += yDiff * 6 * this.tileTimePass;

    //calculate time to pass each internal tiles
    const srcTileCoordinate = this.getPositionFromIndex(src.tileId);
    const desTileCoordinate = this.getPositionFromIndex(des.tileId);
    if (xDiff > 0) {
      const isMovingRight = srcBlockCoordinate.x - desBlockCoordinate.x > 0;
      const newDiff = isMovingRight
        ? srcTileCoordinate.x + (6 - desTileCoordinate.x)
        : 6 - srcTileCoordinate.x + desTileCoordinate.x;
      time += newDiff * this.tileTimePass;
    } else {
      time += Math.abs(srcTileCoordinate.x - desTileCoordinate.x) * this.tileTimePass;
    }
    if (yDiff > 0) {
      const isMovingTop = srcBlockCoordinate.y - desBlockCoordinate.y > 0;
      const newDiff = isMovingTop
        ? srcTileCoordinate.y + (6 - desTileCoordinate.y)
        : 6 - srcTileCoordinate.y + desTileCoordinate.y;
      time += newDiff * this.tileTimePass;
    } else {
      time += Math.abs(srcTileCoordinate.y - desTileCoordinate.y) * this.tileTimePass;
    }

    return time;
  }

  /**
   * Calculates the {x, y} position of an element in a 6x6 array.
   * @param index The index of the element in the 1D array representation.
   * @returns An object with the {x, y} position of the element.
   */
  getPositionFromIndex(index: number): MapCoordinate {
    const x = index % 6;
    const y = Math.floor(index / 6);

    return { x, y } as MapCoordinate;
  }
}
