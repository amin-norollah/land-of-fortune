import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from 'src/shared/services/prisma.service';
import { ConfigService } from '@nestjs/config';

import {
  MapBlockCompressed,
  MapBlocksWithDecodedTiles,
  MapBlocksWithEncodedTiles,
  MapCoordinate,
} from './models/map.model';
import { ResourceTypes, Villages } from '@prisma/client';
import { ResourceTypesService } from '../resource/resourceTypes.service';
import { MapExtraData, MapExtraVillageData, MapTiles } from './models/mapTileData.model';
import { MapProtobufService } from 'src/shared/services/protobuf/mapProtobuf.service';
import { MapConquerTypes, MapTileCode } from 'src/shared/types/mapTypes.type';
import { CustomCacheManagerService } from '../cache/cachManager.service';
import { UserConfigIncluded } from '../users/dtos/userConfig.dto';
@Injectable()
export class MapBlocksService {
  private readonly tileConfigs: { type: string; codes: MapTileCode[] }[] = [
    {
      type: 'desert',
      codes: [MapTileCode.DESERT],
    },
    {
      type: 'land',
      codes: [MapTileCode.LAND],
    },
    {
      type: 'forest',
      codes: [
        MapTileCode.FOREST1,
        MapTileCode.FOREST2,
        MapTileCode.FOREST3,
        MapTileCode.FOREST4,
        MapTileCode.FOREST5,
        MapTileCode.FOREST6,
        MapTileCode.FOREST7,
        MapTileCode.FOREST8,
        MapTileCode.FOREST9,
        MapTileCode.FOREST10,
        MapTileCode.FOREST11,
        MapTileCode.FOREST12,
        MapTileCode.FOREST13,
        MapTileCode.FOREST14,
        MapTileCode.FOREST15,
        MapTileCode.FOREST16,
        MapTileCode.FOREST17,
        MapTileCode.FOREST18,
        MapTileCode.FOREST19,
        MapTileCode.FOREST20,
      ],
    },
    {
      type: 'forest-lake',
      codes: [
        MapTileCode.FOREST_LAKE1,
        MapTileCode.FOREST_LAKE2,
        MapTileCode.FOREST_LAKE3,
        MapTileCode.FOREST_LAKE4,
        MapTileCode.FOREST_LAKE5,
        MapTileCode.FOREST_LAKE6,
      ],
    },
    {
      type: 'mountain',
      codes: [
        MapTileCode.MOUNTAIN1,
        MapTileCode.MOUNTAIN2,
        MapTileCode.MOUNTAIN3,
        MapTileCode.MOUNTAIN4,
        MapTileCode.MOUNTAIN5,
        MapTileCode.MOUNTAIN6,
        MapTileCode.MOUNTAIN7,
        MapTileCode.MOUNTAIN8,
      ],
    },
    {
      type: 'sea',
      codes: [MapTileCode.SEA1, MapTileCode.SEA2, MapTileCode.SEA3],
    },
    {
      type: 'village',
      codes: [MapTileCode.VILLAGE1, MapTileCode.VILLAGE2],
    },
    {
      type: 'city',
      codes: [MapTileCode.CITY1, MapTileCode.CITY2, MapTileCode.CITY3, MapTileCode.CITY4],
    },
  ];

  readonly cacheTTL: number = 30000;

  private readonly logger = new Logger('MapBlocksService');

  constructor(
    private prisma: PrismaService,
    private readonly cacheManager: CustomCacheManagerService,
    private readonly configService: ConfigService,
    private readonly resourceTypesService: ResourceTypesService,
    private readonly protobufService: MapProtobufService
  ) {
    this.cacheTTL = +(configService.get<string>('MAP_BLOCKS_CACHE_TTL') ?? 30000);
  }

  /**
   *
   */
  async createNewBlock(
    mapId: number,
    coordinate: MapCoordinate | string,
    extra?: {
      village: Villages;
      userConfig: UserConfigIncluded;
    }
  ): Promise<MapBlocksWithEncodedTiles> {
    const block: MapBlocksWithEncodedTiles = new MapBlocksWithEncodedTiles(coordinate);
    const generatedTiles = await this.generateTiles(extra);

    //serialize data for save in db and send to front-end
    block.tiles = this.protobufService.serializeData({ tiles: generatedTiles });

    //create map block
    await this.prisma.mapBlocks.create({
      data: {
        coordinate: block.coordinate,
        mapId,
        tiles: Buffer.from(block.tiles),
      },
    });

    //set to cache
    await this.cacheManager.set(`m${mapId}-${block.coordinate}`, block, this.cacheTTL);

    return block;
  }

  /**
   *
   */
  async getBlock(
    mapId: number,
    coordinate: string,
    mode: 'encoded' | 'decoded' = 'encoded'
  ): Promise<MapBlocksWithDecodedTiles | MapBlocksWithEncodedTiles | null> {
    let block: MapBlocksWithEncodedTiles | null = await this.cacheManager.get<MapBlocksWithEncodedTiles>(
      `m${mapId}-${coordinate}`,
      true
    );

    if (!block) {
      const rowData = await this.prisma.mapBlocks.findUnique({
        where: { mapId: mapId, coordinate: coordinate },
      });

      //return null if there is no block exist
      if (!rowData) {
        return null;
      }

      block = {
        mapId: rowData.mapId,
        coordinate: rowData.coordinate,
        tiles: new Uint8Array(rowData.tiles),
      };
      await this.cacheManager.set(`m${mapId}-${coordinate}`, block, this.cacheTTL);
    }

    //
    if (mode === 'encoded') {
      return block;
    } else {
      return {
        coordinate: block.coordinate,
        mapId: block.mapId,
        tiles: this.protobufService.deserializeData(block.tiles).tiles,
      } as MapBlocksWithDecodedTiles;
    }
  }

  /**
   *
   */
  async updateBlockTiles(mapId: number, coordinate: string, tiles: MapTiles[] | Buffer): Promise<void> {
    try {
      let _tiles: Uint8Array;
      if (tiles instanceof Buffer) {
        _tiles = tiles as Buffer;
      } else {
        _tiles = this.protobufService.serializeData({ tiles: tiles });
      }

      //update and renew cache
      const block = await this.prisma.mapBlocks.update({
        where: { mapId: mapId, coordinate: coordinate },
        data: { tiles: Buffer.from(_tiles) },
      });

      await this.cacheManager.set(`m${mapId}-${coordinate}`, block, this.cacheTTL);
    } catch {
      this.logger.error(`500 - mapBlock(${coordinate}) in map(${mapId}) is not found to upgrade`);
    }
  }

  /**
   *
   */
  async getBlocks(mapId: number, coordinates: string[]): Promise<MapBlocksWithEncodedTiles[]> {
    const blocks: MapBlocksWithEncodedTiles[] = [];
    for (const coordinate of coordinates) {
      let block = await this.cacheManager.get<MapBlocksWithEncodedTiles>(`m${mapId}-${coordinate}`, true);

      if (!block) {
        const rowData = await this.prisma.mapBlocks.findUnique({
          where: { mapId: mapId, coordinate: `${coordinate}` },
        });

        //generate see block if there is no valid block in db
        if (!rowData) {
          const buffer = this.protobufService.serializeData({ tiles: this.generateSeeBlock() });
          block = {
            mapId: 0,
            coordinate: coordinate,
            tiles: buffer,
          };
        } else {
          block = {
            mapId: rowData.mapId,
            coordinate: rowData.coordinate,
            tiles: rowData.tiles,
          };

          await this.cacheManager.set(`m${mapId}-${coordinate}`, block, this.cacheTTL);
        }
      }
      blocks.push(block);
    }
    return blocks;
  }

  /**
   *
   */
  generateVillageTile(vilTile: MapTiles, vil: Villages): MapTiles | null {
    //add village to the map and add extra data for it
    vilTile.code = this.tileConfigs.find((x) => x.type === 'village')!.codes[Math.floor(Math.random() * 2)];
    if (!vilTile.extra || !vilTile.extra.conquer) return null;

    vilTile.extra.village = new MapExtraVillageData(vil.id, false, vil.level, vil.title);

    vilTile.extra.conquer.type = 'village' as MapConquerTypes;

    return vilTile;
  }

  /**
   *
   */
  compressed(blocks: MapBlocksWithEncodedTiles[]): MapBlockCompressed[] {
    return blocks.map((block) => {
      return {
        c: block.coordinate,
        t: Object.values(new Uint8Array(block.tiles)),
      };
    });
  }

  /**
   *
   */
  private async generateTiles(data?: { village: Villages; userConfig: UserConfigIncluded }): Promise<MapTiles[]> {
    const resourceTypes: ResourceTypes[] = await this.resourceTypesService.findAll();

    const selectedTypeForAllTiles: string[] = this.getRandomType(
      [
        {
          type: 'desert',
          chance: 3,
          max: 1,
          selected: 0,
        },
        {
          type: 'forest',
          chance: 30,
          max: 10,
          selected: 0,
        },
        {
          type: 'forest-lake',
          chance: 5,
          max: 1,
          selected: 0,
        },
        {
          type: 'sea',
          chance: 5,
          max: 2,
          selected: 0,
        },
        {
          type: 'mountain',
          chance: 10,
          max: 5,
          selected: 0,
        },
        {
          type: 'land',
          chance: 90,
          max: 24,
          selected: 0,
        },
      ],
      36
    );

    //generate tiles
    const tiles: MapTiles[] = [];
    for (let i = 0; i < 36; i++) {
      const selectedType = selectedTypeForAllTiles[i];
      const config = this.tileConfigs.find((c) => c.type === selectedType)!;
      const extraData: MapExtraData = new MapExtraData();
      extraData.resource = [];

      //assign resource
      extraData.resource = this.generateResource(selectedType, resourceTypes);

      tiles.push({
        id: i,
        code: config.codes[Math.floor(Math.random() * config.codes.length)],
        extra: extraData,
      });
    }

    //if this block needs village
    if (data?.village) {
      //add village to the map and add extra data for it
      const vilTile = tiles.find((tile) => tile.id === data.village.tileId);
      if (vilTile) {
        vilTile.extra = undefined;
        vilTile.code = this.tileConfigs.find((x) => x.type === 'city')!.codes[Math.floor(Math.random() * 4)];

        const extraData: MapExtraData = new MapExtraData();
        extraData.village = {
          id: data.village.id,
          capital: data.village.capital,
          level: data.village.level,
          title: data.village.title,
        } as MapExtraVillageData;
        extraData.conquer = {
          userConfigId: data.userConfig.id,
          type: 'village',
          color: data.userConfig.color,
        };

        vilTile.extra = extraData;
      }
    }

    return tiles;
  }

  /**
   *
   */
  private generateResource(type: string, resourceTypes: ResourceTypes[]) {
    switch (type) {
      case 'desert':
        return [];
      case 'land':
        const chance = Math.random() > 0.5 ? 8 : 0;
        return [
          {
            rate: Math.ceil(Math.random() * chance + 4),
            typeId: resourceTypes.find((x) => x.name === 'food')!.id,
          },
        ];
      case 'forest':
        return [
          {
            rate: Math.ceil(Math.random() * 10 + 5),
            typeId: resourceTypes.find((x) => x.name === 'wood')!.id,
          },
          {
            rate: Math.ceil(Math.random() * 5 + 2),
            typeId: resourceTypes.find((x) => x.name === 'stone')!.id,
          },
        ];
      case 'forest-lake':
        return [
          {
            rate: Math.ceil(Math.random() * 5 + 3),
            typeId: resourceTypes.find((x) => x.name === 'wood')!.id,
          },
          {
            rate: Math.ceil(Math.random() * 4 + 12),
            typeId: resourceTypes.find((x) => x.name === 'food')!.id,
          },
        ];
      case 'mountain':
        return [
          {
            rate: Math.ceil(Math.random() * 10 + 5),
            typeId: resourceTypes.find((x) => x.name === 'stone')!.id,
          },
          {
            rate: Math.ceil(Math.random() * 5 + 2),
            typeId: resourceTypes.find((x) => x.name === 'iron')!.id,
          },
        ];
      case 'sea':
        return [
          {
            rate: Math.ceil(Math.random() * 5 + 15),
            typeId: resourceTypes.find((x) => x.name === 'food')!.id,
          },
        ];
    }
  }

  /**
   *
   */
  private generateSeeBlock(): MapTiles[] {
    return new Array(36).fill({}).map((_, i) => {
      return {
        id: i,
        code: 'no',
      } as MapTiles;
    });
  }

  /**
   *
   */
  private getRandomType(
    types: { type: string; chance: number; max: number; selected: number }[],
    numOfTiles: number
  ): string[] {
    const output: string[] = [];
    for (let i = 0; i < numOfTiles; i++) {
      const availableTypes = types.filter((t) => t.selected < t.max);
      const totalAvailableChance = availableTypes.reduce((sum, t) => sum + t.chance, 0);
      const random = Math.random() * totalAvailableChance;

      let accumulatedChance = 0;

      for (const item of availableTypes) {
        accumulatedChance += item.chance;
        if (random < accumulatedChance) {
          if (item.selected < item.max) {
            item.selected += 1;
            output.push(item.type);
          }
          break;
        }
      }
    }

    return output;
  }
}
