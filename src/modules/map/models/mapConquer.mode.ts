import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, Min } from 'class-validator';
import { MapBlocksWithDecodedTiles } from './map.model';
import { MapConquerTypes } from 'src/shared/types/mapTypes.type';

export class CreateNewConquerTile {
  @ApiProperty()
  @IsNotEmpty()
  @IsNumber()
  @Min(1)
  mapId: number;
  @ApiProperty()
  @IsNotEmpty()
  blockCo: string;
  @ApiProperty()
  @IsNotEmpty()
  @IsNumber()
  @Min(0)
  tileId: number;
}

export class UpdateNewConquerTile extends CreateNewConquerTile {
  @ApiProperty()
  @IsNotEmpty()
  type: MapConquerTypes;
}

export interface IMapNeighborsBlocks {
  targetBlock: MapBlocksWithDecodedTiles;
  neighborsBlocks: MapBlocksWithDecodedTiles[];
  addresses: { block: string; tileId: number }[];
}
