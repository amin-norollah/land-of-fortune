import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from 'src/shared/services/prisma.service';
import { ConfigService } from 'src/shared/services/config.service';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import {
  MapBlockCompressed,
  MapBlocksWithTiles,
  MapCoordinate,
  MapTileCode,
  MapTileResources,
  MapTiles,
} from './models/map.model';
import { ResourceTypes, Villages } from '@prisma/client';
import { ResourceTypesService } from '../resource/resourceTypes.service';
@Injectable()
export class MapBlocksService {
  private readonly mapCode: { type: string; codes: MapTileCode[] }[] = [
    {
      type: 'land',
      codes: ['la'],
    },
    {
      type: 'forest',
      codes: ['fa1', 'fa2', 'fa3', 'fa4', 'fa5'],
    },
    {
      type: 'mountain',
      codes: ['mo1', 'mo2', 'mo3'],
    },
    {
      type: 'sea',
      codes: ['se0'],
    },
    {
      type: 'village',
      codes: ['vi'],
    },
  ];

  cacheTTL: number = 30000;

  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private readonly configService: ConfigService,
    private readonly resourceTypesService: ResourceTypesService
  ) {
    this.cacheTTL = +configService.get<string>('MAP_CACHE_TTL');
  }

  /**
   *
   */
  async createNewBlock(initialCoordinate: MapCoordinate): Promise<MapBlocksWithTiles> {
    const blocks: MapBlocksWithTiles = new MapBlocksWithTiles(initialCoordinate);
    const generatedTiles = await this.allTiles();
    blocks.mapTiles = generatedTiles;

    return blocks;
  }

  /**
   *
   */
  async getBlocks(coordinate: MapCoordinate) {
    const blocks = await this.createNewBlock(coordinate);
    return blocks;
  }

  private async allTiles(): Promise<MapTiles[]> {
    const resourceTypes: ResourceTypes[] = await this.resourceTypesService.findAll();

    const tileConfig: {
      type: string;
      resourceTypeIds: number[];
    }[] = [
      { type: 'land', resourceTypeIds: [resourceTypes.find((x) => x.name === 'food').id] },
      {
        type: 'forest',
        resourceTypeIds: [
          resourceTypes.find((x) => x.name === 'wood').id,
          resourceTypes.find((x) => x.name === 'stone').id,
        ],
      },
      {
        type: 'mountain',
        resourceTypeIds: [
          resourceTypes.find((x) => x.name === 'stone').id,
          resourceTypes.find((x) => x.name === 'iron').id,
        ],
      },
      {
        type: 'sea',
        resourceTypeIds: [resourceTypes.find((x) => x.name === 'food').id],
      },
    ];

    const tiles: MapTiles[] = [];

    for (let x = 0; x < 6; x++) {
      for (let y = 0; y < 6; y++) {
        const type = this.getRandomType(
          x === 0 || x === 5 || y === 0 || y === 5
            ? ['land', 'land', 'land', 'forest']
            : [
                'land',
                'land',
                'land',
                'land',
                'land',
                'land',
                'land',
                'forest',
                'forest',
                'mountain',
                'mountain',
                'sea',
                'sea',
                'sea',
              ]
        );
        const config = tileConfig.find((c) => c.type === type)!;
        const code = this.mapCode.find((c) => c.type === config.type)!;
        const tileResources: MapTileResources[] = [];

        // if (config.num > 0) {
        if (Math.random() > 0.5 || ['forest', 'mountain'].includes(config.type)) {
          tileResources.push({
            rate: Math.ceil(Math.random() * 15 + 5),
            resourceTypeId: config.resourceTypeIds[0],
          });
          if (config.resourceTypeIds.length === 2) {
            tileResources.push({
              rate: Math.ceil(Math.random() * 15 + 5),
              resourceTypeId: config.resourceTypeIds[1],
            });
          }
        }
        // }

        tiles.push({
          coordinate: { x, y },
          code: code.codes[Math.floor(Math.random() * code.codes.length)],
          mapTileResources: tileResources,
        });

        // config.num--;
      }
    }

    return tiles;
  }

  compressed(blocks: MapBlocksWithTiles[]): MapBlockCompressed[] {
    return blocks.map((block) => {
      return {
        id: block.id,
        c: `${block.coordinate.x},${block.coordinate.y}`,
        i: block.mapTiles.map((item) => {
          return {
            id: item.id,
            c: `${item.coordinate.x},${item.coordinate.y}`,
            co: item.code,
            e: item.extra,
            r: item.mapTileResources.map((re) => {
              return {
                id: re.resourceTypeId,
                ra: re.rate,
              };
            }),
          };
        }),
      };
    });
  }

  private getRandomType(types: string[]): string {
    return types[Math.floor(Math.random() * types.length)];
  }

  private setExtra(rotate: number, village?: Villages) {
    const str: string[] = [];

    //rotation
    str.push(rotate ? `r${rotate}` : '');

    //village
    str.push(village ? `v-${village.usersId}-${village.level}-${village.title}` : '');

    const result = str.filter((x) => x !== '').join(',');
    return result !== '' ? result : undefined;
  }

  // private getNeighboringTiles(tiles: MapTiles[], tile: MapTiles): MapTiles[] {
  //   const neighbors: MapTiles[] = [];
  //   if (tile.coordinate.x % 2 === 1) {
  //     // Odd row
  //     neighbors.push(
  //       tiles.find((t) => t.coordinate.x === tile.coordinate.x - 1 && t.coordinate.y === tile.coordinate.y - 1)
  //     ); // North West
  //     neighbors.push(
  //       tiles.find((t) => t.coordinate.x === tile.coordinate.x && t.coordinate.y === tile.coordinate.y - 1)
  //     ); // North
  //     neighbors.push(
  //       tiles.find((t) => t.coordinate.x === tile.coordinate.x + 1 && t.coordinate.y === tile.coordinate.y - 1)
  //     ); // North East
  //     neighbors.push(
  //       tiles.find((t) => t.coordinate.x === tile.coordinate.x - 1 && t.coordinate.y === tile.coordinate.y)
  //     ); // South West
  //     neighbors.push(
  //       tiles.find((t) => t.coordinate.x === tile.coordinate.x && t.coordinate.y === tile.coordinate.y + 1)
  //     ); // South
  //     neighbors.push(
  //       tiles.find((t) => t.coordinate.x === tile.coordinate.x + 1 && t.coordinate.y === tile.coordinate.y)
  //     ); // South East
  //   } else {
  //     // Even row
  //     neighbors.push(
  //       tiles.find((t) => t.coordinate.x === tile.coordinate.x - 1 && t.coordinate.y === tile.coordinate.y)
  //     ); // North West
  //     neighbors.push(
  //       tiles.find((t) => t.coordinate.x === tile.coordinate.x && t.coordinate.y === tile.coordinate.y - 1)
  //     ); // North
  //     neighbors.push(
  //       tiles.find((t) => t.coordinate.x === tile.coordinate.x + 1 && t.coordinate.y === tile.coordinate.y)
  //     ); // North East
  //     neighbors.push(
  //       tiles.find((t) => t.coordinate.x === tile.coordinate.x - 1 && t.coordinate.y === tile.coordinate.y + 1)
  //     ); // South West
  //     neighbors.push(
  //       tiles.find((t) => t.coordinate.x === tile.coordinate.x && t.coordinate.y === tile.coordinate.y + 1)
  //     ); // South
  //     neighbors.push(
  //       tiles.find((t) => t.coordinate.x === tile.coordinate.x + 1 && t.coordinate.y === tile.coordinate.y + 1)
  //     ); // South East
  //   }
  //   return neighbors.filter((n) => n !== undefined);
  // }
}
