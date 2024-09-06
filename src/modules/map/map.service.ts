import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from 'src/shared/services/prisma.service';
import { ConfigService } from 'src/shared/services/config.service';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import { MapBlocksService } from './mapBlocks.service';
import { IUpdateMap, MapBlocksWithDecodedTiles, MapCoordinate } from './models/map.model';
import { Maps, UsersConfig, Villages } from '@prisma/client';
import { MapExtraConquerData, MapExtraData } from './models/mapTileData.model';
import { IMapAddress } from './models/mapAddress.model';
@Injectable()
export class MapService {
  cacheTTL: number = 30000;

  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private readonly configService: ConfigService,
    private readonly mapBlocksService: MapBlocksService
  ) {
    this.cacheTTL = +configService.get<string>('MAP_CACHE_TTL');
  }

  /**
   *
   */
  async findOne(mapId: number) {
    let map = await this.cacheManager.get<Maps>(`map-${mapId}`);
    if (!map) {
      map = await this.prisma.maps.findUnique({ where: { id: mapId } });
      await this.cacheManager.set(`map-${mapId}`, map);
    }
    return map;
  }

  /**
   *
   */
  async findActiveMap() {
    let map = await this.cacheManager.get<Maps>('map-active');
    if (!map) {
      const allMaps = await this.prisma.maps.findMany();
      map = allMaps.find((map) => map.active);
      await this.cacheManager.set('map-active', map);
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
        createdAt: new Date(),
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
    await this.cacheManager.set(`map-${mapId}`, updatedMap);
    return updatedMap;
  }

  /**
   *
   */
  async addNewBlockWithVillage(mapId: number, village: Villages, userConfig: UsersConfig) {
    const map = await this.findOne(mapId);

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
  async addNewVillage(address: IMapAddress, village: Villages, userConfig: UsersConfig): Promise<MapExtraData | null> {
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
    let tile = block.tiles.find((x) => x.id === address.tileId);
    if (tile) {
      const previousExtra: MapExtraData = JSON.parse(JSON.stringify(tile.extra));
      tile = this.mapBlocksService.generateVillageTile(tile.id, userConfig, village);

      //update the tile with village data (and renew cache)
      await this.mapBlocksService.updateBlockTiles(address.mapId, address.blockCo, block.tiles);

      //send back resource data for this tile to use in creating new village
      return previousExtra;
    } else return null;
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
    const tile = block.tiles.find((x) => x.id === address.tileId);
    if (tile) {
      const previousConquer: MapExtraConquerData = JSON.parse(JSON.stringify(tile.extra.conquer));
      tile.extra.conquer = { color: color, userConfigId: userConfigId } as MapExtraConquerData;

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
    const tile = block.tiles.find((x) => x.id === village.tileId);
    if (tile && tile.extra?.village && tile.extra.village.id === village.id) {
      if (data.title) {
        tile.extra.village.title = data.title;
      }
      if (data.level) {
        tile.extra.village.level = data.level;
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
    return !notAllowedTileCodes.some((code) => tile.code.startsWith(code));
  }
}
