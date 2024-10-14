import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/shared/services/prisma.service';
import { ConfigService } from '@nestjs/config';

import { MapBlocksService } from './mapBlocks.service';
import { IUpdateMap, MapBlocksWithDecodedTiles, MapCoordinate } from './models/map.model';
import { Maps, Villages } from '@prisma/client';
import { MapExtraConquerData } from './models/mapTileData.model';
import { IMapAddress } from './models/mapAddress.model';
import { CustomCacheManagerService } from '../cache/cachManager.service';
import { UserConfigIncluded } from '../users/dtos/userConfig.dto';
@Injectable()
export class MapService {
  readonly cacheTTL: number = 30000;

  constructor(
    private prisma: PrismaService,
    private readonly cacheManager: CustomCacheManagerService,
    private readonly configService: ConfigService,
    private readonly mapBlocksService: MapBlocksService
  ) {
    this.cacheTTL = +(configService.get<string>('MAP_CACHE_TTL') ?? 30000);
  }

  /**
   *
   */
  async findOne(mapId: number) {
    let map = await this.cacheManager.get<Maps>(`map-${mapId}`);
    if (!map) {
      map = await this.prisma.maps.findUnique({ where: { id: mapId } });
      await this.cacheManager.set(`map-${mapId}`, map, this.cacheTTL);
    }
    return map;
  }

  /**
   *
   */
  async findActiveMap(): Promise<Maps | null> {
    let map = await this.cacheManager.get<Maps>('map-active');
    if (!map) {
      const allMaps = await this.prisma.maps.findMany();
      map = allMaps.find((map) => map.active) ?? null;
      await this.cacheManager.set('map-active', map, this.cacheTTL);
    }
    return map;
  }

  /**
   *
   */
  async initialMap(title: string) {
    //create map
    const map = await this.prisma.maps.create({
      data: {
        title,
        active: true,
        nextCoordinate: '0,1',
        radius: 1,
        maxRadius: 400,
        // maximum -400,-400 to 400,400 tiles
        // with maximum 640,000 user in one map
        // and 23,040,000 tiles per map
        createdAt: new Date(Date.now()),
      },
    });

    //create first block
    const blocks = await this.mapBlocksService.createNewBlock(map.id, new MapCoordinate('0,0'));

    return blocks;
  }

  /**
   *
   */
  async updateOne(mapId: number, map: IUpdateMap) {
    const updatedMap = await this.prisma.maps.update({
      where: {
        id: mapId,
      },
      data: map,
    });

    await this.cacheManager.del('map-active');
    await this.cacheManager.set(`map-${mapId}`, updatedMap, this.cacheTTL);
    return updatedMap;
  }

  /**
   *
   */
  async addNewBlockWithVillage(mapId: number, village: Villages, userConfig: UserConfigIncluded): Promise<boolean> {
    const map = await this.findOne(mapId);
    if (!map) return false;

    //create block
    await this.mapBlocksService.createNewBlock(mapId, map.nextCoordinate, { village, userConfig });

    //calculate next block
    if (map.nextCoordinate !== `${map.maxRadius},${map.maxRadius}`) {
      await this.assignNextCoordinate(map);
    } else {
      //deactivate current map
      await this.updateOne(mapId, { active: false });
      //create new map
      await this.initialMap('Map' + map.id + 1);
      //remove old active map from cache
      await this.cacheManager.del('map-active');
    }
    return true;
  }

  /**
   *
   */
  private async assignNextCoordinate(map: Maps) {
    const co = new MapCoordinate(map.nextCoordinate);
    let nextCoordinate: string = '';
    let increaseRadius: boolean = false;

    //calculate next coordinate
    //next radius
    if (co.x === map.radius && co.y === map.radius) {
      nextCoordinate = `${map.radius},${map.radius + 1}`;
      increaseRadius = true;
    }
    //south
    else if (co.y === map.radius && co.x !== -1 * map.radius) {
      nextCoordinate = `${co.x - 1},${co.y}`;
    }
    //west
    else if (co.x === -1 * map.radius && co.y !== -1 * map.radius) {
      nextCoordinate = `${co.x},${co.y - 1}`;
    }
    //north
    else if (co.y === -1 * map.radius && co.x !== map.radius) {
      nextCoordinate = `${co.x + 1},${co.y}`;
    }
    //east
    else if (co.x === map.radius && co.y !== map.radius) {
      nextCoordinate = `${co.x},${co.y + 1}`;
    }

    //add to db
    await this.updateOne(map.id, {
      nextCoordinate,
      radius: increaseRadius ? map.radius + 1 : undefined,
    });
  }

  /**
   *
   */
  async addNewVillage(address: IMapAddress, village: Villages): Promise<boolean> {
    //fetch related block
    const block = (await this.mapBlocksService.getBlock(
      address.mapId,
      address.blockCo,
      'decoded'
    )) as MapBlocksWithDecodedTiles;

    if (!block || address.tileId < 0 || address.tileId > 35) {
      return false;
    }

    //add village
    const index = block.tiles.findIndex((x) => x.id === address.tileId);
    if (index >= 0) {
      const tileWithVillage = this.mapBlocksService.generateVillageTile(block.tiles[index], village);
      if (!tileWithVillage) return false;

      block.tiles[index] = tileWithVillage;

      //update the tile with village data (and renew cache)
      await this.mapBlocksService.updateBlockTiles(address.mapId, address.blockCo, block.tiles);

      //send back resource data for this tile to use if valuable
      return true;
    } else return false;
  }

  /**
   *
   */
  async conquerTile(address: IMapAddress, userConfigId: number, color: string): Promise<MapExtraConquerData | null> {
    //fetch related block
    const block = (await this.mapBlocksService.getBlock(
      address.mapId,
      address.blockCo,
      'decoded'
    )) as MapBlocksWithDecodedTiles;

    if (!block || address.tileId < 0 || address.tileId > 35) {
      return null;
    }

    //add village
    const index = block.tiles.findIndex((x) => x.id === address.tileId);
    if (index >= 0 && block.tiles[index]) {
      //guard
      if (!block.tiles[index].extra) return null;

      const previousConquer: MapExtraConquerData = JSON.parse(JSON.stringify(block.tiles[index].extra!.conquer));
      block.tiles[index].extra!.conquer = { color: color, userConfigId: userConfigId } as MapExtraConquerData;

      //update the tile with village data (and renew cache)
      await this.mapBlocksService.updateBlockTiles(address.mapId, address.blockCo, block.tiles);

      //send back last conquer data
      return previousConquer;
    } else return null;
  }

  /**
   *
   */
  async updateVillageData(
    village: Villages,
    data: {
      title?: string;
      level?: number;
    }
  ): Promise<boolean> {
    //fetch related block
    const block = (await this.mapBlocksService.getBlock(
      village.mapId,
      village.coordinate,
      'decoded'
    )) as MapBlocksWithDecodedTiles;

    if (!block || village.tileId < 0 || village.tileId > 35) {
      return false;
    }

    //add village
    const index = block.tiles.findIndex((x) => x.id === village.tileId);
    //guard
    if (
      block.tiles[index].extra &&
      block.tiles[index].extra!.village &&
      index >= 0 &&
      block.tiles[index].extra!.village &&
      block.tiles[index].extra!.village!.id === village.id
    ) {
      if (data.title) {
        block.tiles[index].extra!.village!.title = data.title;
      }
      if (data.level) {
        block.tiles[index].extra!.village!.level = data.level;
      }

      //update the tile with village data (and renew cache)
      await this.mapBlocksService.updateBlockTiles(village.mapId, village.coordinate, block.tiles);

      return true;
    } else return false;
  }

  /**
   *
   */
  async validateTileForAddVillage(address: IMapAddress) {
    //fetch related block
    const block = (await this.mapBlocksService.getBlock(
      address.mapId,
      address.blockCo,
      'decoded'
    )) as MapBlocksWithDecodedTiles;

    if (!block || address.tileId < 0 || address.tileId > 35) {
      return false;
    }

    //validate
    const tile = block.tiles.find((x) => x.id === address.tileId);

    const notAllowedTileCodes = ['mo', 'se', 'vi', 'ci', 'de', 'no'];
    return !notAllowedTileCodes.some((code) => tile!.code.startsWith(code));
  }
}
