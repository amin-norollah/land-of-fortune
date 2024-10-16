import { Injectable } from '@nestjs/common';
import { MapProtobufService } from 'src/shared/services/protobuf/mapProtobuf.service';
import { MapBlocksService } from './mapBlocks.service';
import { MapBlocksWithDecodedTiles, MapCoordinate } from './models/map.model';
import { IMapNeighborsBlocks } from './models/mapConquer.mode';
import { IMapAddress } from './models/mapAddress.model';
@Injectable()
export class MapNeighborsService {
  constructor(
    private readonly mapBlocksService: MapBlocksService,
    private readonly protobufService: MapProtobufService
  ) {}

  /**
   *
   */
  async findNeighborsBlocks(address: IMapAddress): Promise<IMapNeighborsBlocks> {
    //find all neighbors if any
    const neighbors = this.findNeighborsBlockIds(address.blockCo, address.tileId);

    //find this block and other neighbors if exist
    const targetBlock: MapBlocksWithDecodedTiles = (await this.mapBlocksService.getBlock(
      address.mapId,
      address.blockCo,
      'decoded'
    )) as MapBlocksWithDecodedTiles;

    const neighborsBlocks: MapBlocksWithDecodedTiles[] = [];
    if (neighbors.length > 0) {
      const _neighborsBlocks = await this.mapBlocksService.getBlocks(address.mapId, neighbors);
      _neighborsBlocks.forEach((neighbor) => {
        neighborsBlocks.push({
          coordinate: neighbor.coordinate,
          mapId: neighbor.mapId,
          tiles: this.protobufService.deserializeData(neighbor.tiles).tiles,
        } as MapBlocksWithDecodedTiles);
      });
    }

    //find all neighbors addresses
    const addresses = this.findNeighborsTileAddresses(address.blockCo, address.tileId);

    return { targetBlock: targetBlock, neighborsBlocks: neighborsBlocks, addresses: addresses };
  }

  /**
   *
   */
  extractTiles(data: IMapNeighborsBlocks, targetTileId: number) {
    const targetTile = data.targetBlock.tiles.find((x) => x.id === targetTileId)!;

    const otherTiles = data.addresses.map((address) => {
      const tmp =
        data.neighborsBlocks.find((neighborBlock) => address.block === neighborBlock.coordinate) || data.targetBlock;

      return tmp.tiles.find((tile) => tile.id === address.tileId)!;
    });

    return { targetTile, otherTiles };
  }

  /**
   *
   */
  private findNeighborsBlockIds(blockCo: string, tileId: number) {
    const row = Math.floor(tileId / 6);
    const col = tileId % 6;

    //return no neighbors
    if (row > 0 && row < 5 && col > 0 && col < 5) return [];

    const coordinate = new MapCoordinate(blockCo);

    //north west
    if (row === 0 && col === 0) {
      return [`${coordinate.x},${coordinate.y - 1}`, `${coordinate.x - 1},${coordinate.y}`];
    }

    //north east
    if (row === 0 && col === 5) {
      return [
        `${coordinate.x},${coordinate.y - 1}`,
        `${coordinate.x + 1},${coordinate.y - 1}`,
        `${coordinate.x + 1},${coordinate.y}`,
      ];
    }

    //south east
    if (row === 5 && col === 5) {
      return [`${coordinate.x},${coordinate.y + 1}`, `${coordinate.x + 1},${coordinate.y}`];
    }

    //south west
    if (row === 5 && col === 0) {
      return [
        `${coordinate.x - 1},${coordinate.y}`,
        `${coordinate.x - 1},${coordinate.y + 1}`,
        `${coordinate.x},${coordinate.y + 1}`,
      ];
    }

    //north
    if (row === 0) {
      return [`${coordinate.x},${coordinate.y - 1}`];
    }

    //east
    if (col === 5) {
      return [`${coordinate.x + 1},${coordinate.y}`];
    }

    //south
    if (row === 5) {
      return [`${coordinate.x},${coordinate.y + 1}`];
    }

    //west
    if (col === 0) {
      return [`${coordinate.x - 1},${coordinate.y}`];
    }

    return [];
  }

  /**
   *
   */
  private findNeighborsTileAddresses(blockCo: string, tileId: number) {
    const row = Math.floor(tileId / 6);
    const col = tileId % 6;

    //return no neighbors
    if (row > 0 && row < 5 && col > 0 && col < 5)
      return row % 2 === 0
        ? //for even lines
          [
            { block: blockCo, tileId: tileId - 1 },
            { block: blockCo, tileId: tileId - 6 },
            { block: blockCo, tileId: tileId - 5 },
            { block: blockCo, tileId: tileId + 1 },
            { block: blockCo, tileId: tileId + 6 },
            { block: blockCo, tileId: tileId + 7 },
          ]
        : //for odd lines
          [
            { block: blockCo, tileId: tileId - 1 },
            { block: blockCo, tileId: tileId - 7 },
            { block: blockCo, tileId: tileId - 6 },
            { block: blockCo, tileId: tileId + 1 },
            { block: blockCo, tileId: tileId + 5 },
            { block: blockCo, tileId: tileId + 6 },
          ];

    const coordinate = new MapCoordinate(blockCo);

    //north west
    if (row === 0 && col === 0) {
      return [
        { block: `${coordinate.x - 1},${coordinate.y}`, tileId: 5 },
        { block: `${coordinate.x},${coordinate.y - 1}`, tileId: 30 },
        { block: `${coordinate.x},${coordinate.y - 1}`, tileId: 31 },
        { block: blockCo, tileId: 1 },
        { block: blockCo, tileId: 6 },
        { block: blockCo, tileId: 7 },
      ];
    }

    //north east
    if (row === 0 && col === 5) {
      return [
        { block: blockCo, tileId: 4 },
        { block: `${coordinate.x},${coordinate.y - 1}`, tileId: 35 },
        { block: `${coordinate.x + 1},${coordinate.y - 1}`, tileId: 30 },
        { block: `${coordinate.x + 1},${coordinate.y}`, tileId: 0 },
        { block: blockCo, tileId: 11 },
        { block: `${coordinate.x + 1},${coordinate.y}`, tileId: 6 },
      ];
    }

    //south east
    if (row === 5 && col === 5) {
      return [
        { block: blockCo, tileId: 34 },
        { block: blockCo, tileId: 28 },
        { block: blockCo, tileId: 29 },
        { block: `${coordinate.x + 1},${coordinate.y}`, tileId: 30 },
        { block: `${coordinate.x},${coordinate.y + 1}`, tileId: 4 },
        { block: `${coordinate.x},${coordinate.y + 1}`, tileId: 5 },
      ];
    }

    //south west
    if (row === 5 && col === 0) {
      return [
        { block: `${coordinate.x - 1},${coordinate.y}`, tileId: 35 },
        { block: `${coordinate.x - 1},${coordinate.y}`, tileId: 29 },
        { block: blockCo, tileId: 24 },
        { block: blockCo, tileId: 31 },
        { block: `${coordinate.x},${coordinate.y + 1}`, tileId: 0 },
        { block: `${coordinate.x - 1},${coordinate.y + 1}`, tileId: 5 },
      ];
    }

    //north
    if (row === 0) {
      return [
        { block: blockCo, tileId: tileId - 1 },
        { block: `${coordinate.x},${coordinate.y - 1}`, tileId: tileId + 30 },
        { block: `${coordinate.x},${coordinate.y - 1}`, tileId: tileId + 31 },
        { block: blockCo, tileId: tileId + 1 },
        { block: blockCo, tileId: tileId + 7 },
        { block: blockCo, tileId: tileId + 6 },
      ];
    }

    //east
    if (col === 5) {
      return row % 2 === 0
        ? //for even lines
          [
            { block: blockCo, tileId: tileId - 1 },
            { block: blockCo, tileId: tileId - 6 },
            { block: `${coordinate.x + 1},${coordinate.y}`, tileId: tileId - 11 },
            { block: `${coordinate.x + 1},${coordinate.y}`, tileId: tileId - 5 },
            { block: `${coordinate.x + 1},${coordinate.y}`, tileId: tileId + 1 },
            { block: blockCo, tileId: tileId + 6 },
          ]
        : //for odd lines
          [
            { block: blockCo, tileId: tileId - 1 },
            { block: blockCo, tileId: tileId - 7 },
            { block: blockCo, tileId: tileId - 6 },
            { block: `${coordinate.x + 1},${coordinate.y}`, tileId: tileId - 5 },
            { block: blockCo, tileId: tileId + 6 },
            { block: blockCo, tileId: tileId + 5 },
          ];
    }

    //south
    if (row === 5) {
      return [
        { block: blockCo, tileId: tileId - 1 },
        { block: blockCo, tileId: tileId - 7 },
        { block: blockCo, tileId: tileId - 6 },
        { block: blockCo, tileId: tileId + 1 },
        { block: `${coordinate.x},${coordinate.y + 1}`, tileId: tileId - 30 },
        { block: `${coordinate.x},${coordinate.y + 1}`, tileId: tileId - 29 },
      ];
    }

    //west
    if (col === 0) {
      return row % 2 === 0
        ? //for even lines
          [
            { block: `${coordinate.x - 1},${coordinate.y}`, tileId: tileId + 5 },
            { block: blockCo, tileId: tileId - 6 },
            { block: blockCo, tileId: tileId - 5 },
            { block: blockCo, tileId: tileId + 1 },
            { block: blockCo, tileId: tileId + 6 },
            { block: blockCo, tileId: tileId + 7 },
          ]
        : //for odd lines
          [
            { block: `${coordinate.x - 1},${coordinate.y}`, tileId: tileId + 5 },
            { block: `${coordinate.x - 1},${coordinate.y}`, tileId: tileId - 1 },
            { block: blockCo, tileId: tileId - 6 },
            { block: blockCo, tileId: tileId + 1 },
            { block: blockCo, tileId: tileId + 5 },
            { block: `${coordinate.x - 1},${coordinate.y}`, tileId: tileId + 11 },
          ];
    }

    return [];
  }
}
