import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from 'src/shared/services/prisma.service';

import { UsersService } from '../users/user.service';
import { UsersConfigService } from '../users/userConfig.service';
import { CreateUserDto } from '../users/dtos/user.dto';
import { UsersScoreService } from '../users/userScores.service';
import { CreateUserConfigDto, UserConfigIncluded } from '../users/dtos/userConfig.dto';
import { UserPrefix } from 'src/shared/types/userPrefix.type';
import { MapService } from '../map/map.service';
import { VillageService } from '../village/village.service';
import { CreateVillageDto, VillageWithPeople } from '../village/dtos/village.dto';
import { Score, User, Villages } from '@prisma/client';
import { MapBlocksService } from '../map/mapBlocks.service';
import { BodyAttackPeopleDto, CreateAttackDto } from '../attack/models/attack.dto';
import { AttackService } from '../attack/attack.service';
import { PeopleService } from '../people/people.service';
import { PeopleTypesService } from '../people/peopleTypes.service';
import { MapBlocksWithDecodedTiles, MapCoordinate } from '../map/models/map.model';
import { CustomCacheManagerService } from '../cache/cachManager.service';
import { VillageNameService } from '../village/villageName.service';

export enum AICacheKeys {
  AI_USER = 'AI_USER',
  AI_USER_CONFIG = 'AI_USER_CONFIG',
  AI_SCORE = 'AI_SCORE',
  AI_VILLAGES = 'AI_VILLAGES',
}

export interface IAiInfo {
  user: User;
  config: UserConfigIncluded | null;
  score: Score | null;
  villages: VillageWithPeople[];
}

@Injectable()
export class AiHelperService {
  readonly cacheTTL: number;
  readonly firstName = 'Jasper';
  readonly lastName = 'Quinn';

  constructor(
    private prisma: PrismaService,
    private readonly cacheManager: CustomCacheManagerService,
    private readonly configService: ConfigService,
    private readonly userService: UsersService,
    private readonly userConfigService: UsersConfigService,
    private readonly scoreService: UsersScoreService,
    private readonly mapService: MapService,
    private readonly vilService: VillageService,
    private readonly peopleService: PeopleService,
    private readonly peopleTypesService: PeopleTypesService,
    private readonly mapBlockService: MapBlocksService,
    private readonly attackService: AttackService,
    private readonly vilNameService: VillageNameService
  ) {
    this.cacheTTL = +(this.configService.get<string>('AI_CACHE_TTL') ?? 30000);
  }

  /**
   * get all related data and cache them
   */
  async getAiUserData(): Promise<IAiInfo> {
    //try to get user data from cache
    let user = await this.cacheManager.get<User>(AICacheKeys.AI_USER);

    if (!user) {
      //if not in cache, fetch from the database
      user = await this.userService.findByTelegramId('0');
      if (!user) {
        user = await this.initialUser();
      }
      await this.cacheManager.set(AICacheKeys.AI_USER, user, this.cacheTTL);
    }

    //try to get user config from cache
    let config = await this.cacheManager.get<UserConfigIncluded>(AICacheKeys.AI_USER_CONFIG);

    if (!config) {
      config = await this.userConfigService.findByUserId({
        id: user.id,
        username: user.username,
        configId: 0, // not used
        lang: 'en', // not used
      });
      await this.cacheManager.set(AICacheKeys.AI_USER_CONFIG, config, this.cacheTTL);
    }

    //try to get user score from cache
    let score = await this.cacheManager.get<Score>(AICacheKeys.AI_SCORE);

    if (!score) {
      score = await this.scoreService.findByUsersConfigId(config!.id);
      await this.cacheManager.set(AICacheKeys.AI_SCORE, score, this.cacheTTL);
    }

    //try to get villages from cache
    let villages = await this.cacheManager.get<VillageWithPeople[]>(AICacheKeys.AI_VILLAGES);

    if (!villages) {
      villages = await this.vilService.findAllWithoutCacheWithPeople(config!.id);
      await this.cacheManager.set(AICacheKeys.AI_VILLAGES, villages, this.cacheTTL);
    }

    return {
      user,
      config,
      score,
      villages,
    };
  }

  /**
   * Initial AI user for first time (NOTE: just one time)
   *
   * creating new AI user with its config, map block and score
   */
  async initialUser() {
    //create user
    const createUser: CreateUserDto = {
      status: true,
      telId: '0',
      telPremium: false,
      username: 'ai',
    };
    const user = await this.userService.create(createUser);

    //create config
    const createUserConfig: CreateUserConfigDto = {
      prefix: 'King' as UserPrefix,
      name: this.firstName + ' ' + this.lastName,
      image: 'm-2',
      level: 2,
      progress: 0,
      lang: 'en',
      color: '#7d1616',
      happiness: 100,
      conquered: 1,
      usersId: user.id,
    };
    const userConfig = await this.userConfigService.create(
      {
        id: user.id,
        username: user.username,
        configId: 0, //not used
        lang: 'en', //not used
      },
      createUserConfig
    );

    //add new village
    await this.addNewBlockVillage(userConfig);

    return user;
  }

  /**
   * add new village to the map
   */
  async addNewBlockVillage(config?: UserConfigIncluded) {
    //get ai data
    if (!config) {
      config = (await this.getAiUserData()).config!;
    }

    //create first village and add it to the map
    const map = await this.mapService.findActiveMap();
    if (!map) {
      throw new Error('No active map found!');
    }

    const createVillageDto: CreateVillageDto = {
      title: await this.vilNameService.getRandomName(),
      mapId: map.id,
      coordinate: map.nextCoordinate,
      tileId: 15,
      capital: true,
      level: 1,
      defense: 150,
      traps: 0,
      peopleRate: 2,
      maxPeople: 25,
      usersConfigId: config.id,
    };
    const village = await this.vilService.create(config.id, createVillageDto);
    await this.mapService.addNewBlockWithVillage(map.id, village, config);

    //create 2 types of people for this ai village
    const peopleTypes = (await this.peopleTypesService.findAll()).filter((x) =>
      ['archer', 'swordsman'].includes(x.name)
    );
    await this.peopleService.createPeople(village.id, peopleTypes);
  }

  /**
   * upgrade villages level, defense and traps.
   */
  async upgradeVillages() {
    const info = await this.getAiUserData();
    const maxLevel = +(this.configService.get<string>('AI_MAX_LEVEL') ?? 0);
    const upgradeDefense = +(this.configService.get<string>('AI_UPGRADE_DEFENSE') ?? 0);
    const upgradeMaxTraps = +(this.configService.get<string>('AI_UPGRADE_MAX_TRAPS') ?? 0);
    const upgradeTraps = +(this.configService.get<string>('AI_UPGRADE_TRAPS') ?? 0);

    for (const vil of info.villages) {
      if (vil.level <= maxLevel) {
        await this.vilService.updateOne(info.config!.id, vil.id, {
          level: 1,
          defense: upgradeDefense,
          traps: vil.traps <= upgradeMaxTraps ? upgradeTraps : undefined,
        });

        //update village level on the map
        await this.vilService.updateOne(info.config!.id, vil.id, { level: 1 });
        vil.level++;

        const block = (await this.mapBlockService.getBlock(
          vil.mapId,
          vil.coordinate,
          'decoded'
        )) as MapBlocksWithDecodedTiles;
        if (vil.tileId >= 0 && vil.tileId < 36) {
          if (block.tiles[vil.tileId].extra && block.tiles[vil.tileId].extra?.village) {
            block.tiles[vil.tileId].extra!.village!.level++;
          }
          await this.mapBlockService.updateBlockTiles(vil.mapId, vil.coordinate, block.tiles);
        }
      }
    }
  }

  /**
   * claim tiles; one per each day. maximum 20 tiles
   */
  async claimTile(mapId: number, coordinate: string) {
    const block = await this.mapBlockService.getBlock(mapId, coordinate, 'decoded');

    //TODO:
    //find tile to claim

    //TODO:
    //claim a tile if any available
  }

  /**
   *
   */
  async developTile(mapId: number, coordinate: string) {
    const block = await this.mapBlockService.getBlock(mapId, coordinate, 'decoded');

    //TODO:
    //find tile to develop

    //TODO:
    //find type of develop suitable for this tile

    //TODO:
    //develop a tile if any available
  }

  /**
   *
   */
  async processAttacks() {
    let lastId = 0; //start with the first record
    let batch: Villages[] = [];
    const batchSize = 100;

    //get ai information
    const info = await this.getAiUserData();
    if (info.villages.length === 0) {
      return;
    }

    do {
      //fetch the next batch of villages using a cursor
      batch = await this.prisma.villages.findMany({
        where: {
          id: {
            gt: lastId,
          },
        },
        take: batchSize,
        orderBy: {
          id: 'asc',
        },
      });

      //process each village in the batch
      for (const village of batch) {
        await this.attack(info, village);
        lastId = village.id;
      }
    } while (batch.length > 0);
  }

  /**
   *
   */
  private async attack(aiInfo: IAiInfo, desVillage: Villages) {
    //find ai village
    const srcVilBlock = this.calculateNearestAIBlock(desVillage.coordinate);
    const srcVil = aiInfo.villages.find((x) => x.coordinate === srcVilBlock);
    //return if there is no ai found there
    if (!srcVil) {
      return;
    }

    //return if it is ai village
    if (desVillage.usersConfigId === aiInfo.config?.id) {
      return;
    }

    //for new villages
    if (desVillage.level < 2) {
      return;
    }

    //get destination user config
    const desUserConfig = await this.userConfigService.findByUserConfigId(desVillage.usersConfigId);
    if (!desUserConfig) return;

    //calculate army to attack
    const powerRange: 'low' | 'medium' | 'high' = srcVil.level < 4 ? 'low' : 'medium';
    const agents: BodyAttackPeopleDto[] = this.generatePeopleToAttack(srcVil, powerRange);

    //calculate finish time
    const timeSpan = this.attackService.calcAttackTimeSpan(
      { mapId: srcVil.mapId, blockCo: srcVil.coordinate, tileId: srcVil.tileId },
      {
        mapId: desVillage.mapId,
        blockCo: desVillage.coordinate,
        tileId: desVillage.tileId,
      }
    );
    //to make the attack time random
    const reductionTime = Math.floor((Math.random() * timeSpan) / 50);
    const finishAt = new Date(Date.now() + (timeSpan - reductionTime) * 1000);

    //create attack
    const attack: CreateAttackDto = {
      finishedAt: finishAt,
      type: 'raiding',
      members: `${this.firstName},${desUserConfig.name}`,
      srcVillageId: srcVil.id,
      destVillageId: desVillage.id,
      srcUserConfigId: aiInfo.config!.id,
      desUserConfigId: desUserConfig.id,
      srcAddress: { mapId: srcVil.mapId, blockCo: srcVil.coordinate, tileId: srcVil.tileId },
      desAddress: {
        mapId: desVillage.mapId,
        blockCo: desVillage.coordinate,
        tileId: desVillage.tileId,
      },
    };

    //create attack
    await this.attackService.create(
      {
        id: '', //not used
        username: 'ai',
        configId: 0, //not used
        lang: 'en', //not used
      },
      attack,
      agents
    );

    //send notification about attack to defender
    await this.userConfigService.manageNotification(desUserConfig.usersId, desUserConfig.id, 'add');
  }

  /**
   *
   */
  private generatePeopleToAttack(vil: VillageWithPeople, powerRange: 'low' | 'medium' | 'high'): BodyAttackPeopleDto[] {
    return vil.people.map((person) => {
      let rnd = 0;
      switch (powerRange) {
        case 'low':
          rnd = Math.ceil(Math.random() * 3) + 2;
          break;
        case 'medium':
          rnd = Math.ceil(Math.random() * 6) + 5;
          break;
        case 'high':
          rnd = Math.ceil(Math.random() * 8) + 10;
          break;
      }
      return {
        num: rnd * (vil.level - 1) + rnd,
        peopleId: person.id,
      };
    });
  }

  /**
   * Check AI block
   */
  checkAIBlock(_block: string) {
    const block = new MapCoordinate(_block);
    const conditionX = block.x % 8 === 0; //for 8 or -8 and ...
    const conditionY = block.y % 8 === 0;
    return (conditionX && conditionY) || (conditionX && block.y === 0) || (conditionY && block.x === 0);
  }

  /**
   * Calculates the nearest AI block based on the given coordinates.
   * An AI block is defined as a block where either coordinate is a multiple of 8.
   *
   * @param {string} _block - A string representing the coordinates in the format "x,y".
   * @returns {string} The coordinates of the nearest AI block in the format "x,y".
   */
  calculateNearestAIBlock(_block: string): string {
    const block = new MapCoordinate(_block);
    const x = block.x;
    const y = block.y;

    //calculate nearest multiples of 8
    const nearestX = Math.round(x / 8) * 8;
    const nearestY = Math.round(y / 8) * 8;

    return `${nearestX},${nearestY}`;
  }
}
