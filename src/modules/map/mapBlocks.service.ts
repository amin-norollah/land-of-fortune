import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from 'src/shared/services/prisma.service';
import { ConfigService } from 'src/shared/services/config.service';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import {
  MapBlockCompressed,
  MapBlocksWithDecodedTiles,
  MapBlocksWithEncodedTiles,
  MapCoordinate,
} from './models/map.model';
import { ResourceTypes, UsersConfig, Villages } from '@prisma/client';
import { ResourceTypesService } from '../resource/resourceTypes.service';
import { MapExtraData, MapExtraVillageData, MapTiles } from './models/mapTileData.model';
import { MapProtobufService } from 'src/shared/services/protobuf/mapProtobuf.service';
import { ResourceFixTypes } from 'src/shared/types/resourceTypes.type';
import { MapConquerTypes, MapTileCode } from 'src/shared/types/mapTypes.type';
@Injectable()
export class MapBlocksService {
  private readonly tileConfigs: { type: string; codes: MapTileCode[]; resources: ResourceFixTypes[] }[] = [
    {
      type: 'desert',
      codes: [MapTileCode.DESERT],
      resources: [],
    },
    {
      type: 'land',
      codes: [MapTileCode.LAND],
      resources: ['food'],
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
      ],
      resources: ['wood', 'stone'],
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
      resources: ['stone', 'iron'],
    },
    {
      type: 'sea',
      codes: [MapTileCode.SEA1, MapTileCode.SEA2, MapTileCode.SEA3],
      resources: ['food'],
    },
    {
      type: 'village',
      codes: [MapTileCode.VILLAGE1, MapTileCode.VILLAGE2],
      resources: [],
    },
    {
      type: 'city',
      codes: [MapTileCode.CITY1, MapTileCode.CITY2, MapTileCode.CITY3, MapTileCode.CITY4],
      resources: [],
    },
  ];

  cacheTTL: number = 30000;

  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private readonly configService: ConfigService,
    private readonly resourceTypesService: ResourceTypesService,
    private readonly protobufService: MapProtobufService
  ) {
    this.cacheTTL = +configService.get<string>('MAP_BLOCKS_CACHE_TTL');
  }

  /**
   *
   */
  async createNewBlock(
    mapId: number,
    coordinate: MapCoordinate | string,
    extra?: {
      village: Villages;
      userConfig: UsersConfig;
    }
  ): Promise<MapBlocksWithEncodedTiles> {
    const block: MapBlocksWithEncodedTiles = new MapBlocksWithEncodedTiles(coordinate);
    const generatedTiles = await this.generateTiles(extra.village, extra.userConfig);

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
    await this.cacheManager.set(`m${mapId}-${block.coordinate}`, block);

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
    let block: MapBlocksWithEncodedTiles = await this.cacheManager.get<MapBlocksWithEncodedTiles>(
      `m${mapId}-${coordinate}`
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
      await this.cacheManager.set(`m${mapId}-${coordinate}`, block);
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

    await this.cacheManager.set(`m${mapId}-${coordinate}`, block);
  }

  /**
   *
   */
  async getBlocks(mapId: number, coordinates: string[]): Promise<MapBlocksWithEncodedTiles[]> {
    const blocks: MapBlocksWithEncodedTiles[] = [];
    for (const coordinate of coordinates) {
      let block = await this.cacheManager.get<MapBlocksWithEncodedTiles>(`m${mapId}-${coordinate}`);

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
          await this.cacheManager.set(`m${mapId}-${coordinate}`, block);
        }
      }
      blocks.push(block);
    }
    return blocks;
  }

  /**
   *
   */
  generateVillageTile(tileId: number, userConfig: UsersConfig, vil: Villages): MapTiles {
    //add village to the map and add extra data for it
    const vilTile = new MapTiles();
    vilTile.id = tileId;
    vilTile.code = this.tileConfigs.find((x) => x.type === 'village').codes[Math.floor(Math.random() * 2)];

    const extraData: MapExtraData = new MapExtraData();
    extraData.village = {
      id: vil.id,
      capital: false,
      level: vil.level,
      title: vil.title,
    } as MapExtraVillageData;

    extraData.conquer = {
      type: 'village' as MapConquerTypes,
      userConfigId: userConfig.id,
      color: userConfig.color,
    };

    vilTile.extra = extraData;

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
  private async generateTiles(vil?: Villages, userConfig?: UsersConfig): Promise<MapTiles[]> {
    const resourceTypes: ResourceTypes[] = await this.resourceTypesService.findAll();

    //generate tiles
    const tiles: MapTiles[] = [];
    for (let x = 0; x < 6; x++) {
      for (let y = 0; y < 6; y++) {
        const selectedType = this.getRandomType(
          x === 0 || x === 5 || y === 0 || y === 5
            ? ['land', 'land', 'land', 'forest']
            : [
                'desert',
                'land',
                'land',
                'land',
                'land',
                'land',
                'land',
                'land',
                'land',
                'land',
                'forest',
                'forest',
                'forest',
                'mountain',
                'mountain',
                'mountain',
                'sea',
                'sea',
                'sea',
                'sea',
              ]
        );
        const config = this.tileConfigs.find((c) => c.type === selectedType)!;
        const extraData: MapExtraData = new MapExtraData();
        extraData.resource = [];

        //assign resource
        if ((config.resources.length >= 1 && Math.random() > 0.5) || ['forest', 'mountain'].includes(config.type)) {
          extraData.resource.push({
            rate: Math.ceil(Math.random() * 15 + 5),
            typeId: resourceTypes.find((x) => x.name === config.resources[0]).id,
          });
          if (config.resources.length === 2) {
            extraData.resource.push({
              rate: Math.ceil(Math.random() * 15 + 5),
              typeId: resourceTypes.find((x) => x.name === config.resources[1]).id,
            });
          }
        }

        tiles.push({
          id: x * 6 + y,
          code: config.codes[Math.floor(Math.random() * config.codes.length)],
          extra: extraData,
        });
      }
    }

    //if this block needs village
    if (vil) {
      //add village to the map and add extra data for it
      const vilTile = tiles.find((tile) => tile.id === vil.tileId);
      vilTile.extra = undefined;
      vilTile.code = this.tileConfigs.find((x) => x.type === 'city').codes[Math.floor(Math.random() * 4)];

      const extraData: MapExtraData = new MapExtraData();
      extraData.village = {
        id: vil.id,
        capital: vil.capital,
        level: vil.level,
        title: vil.title,
      } as MapExtraVillageData;
      extraData.conquer = {
        userConfigId: userConfig.id,
        type: 'village',
        color: userConfig.color,
      };

      vilTile.extra = extraData;
    }

    return tiles;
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
  private getRandomType(types: string[]): string {
    return types[Math.floor(Math.random() * types.length)];
  }
}
