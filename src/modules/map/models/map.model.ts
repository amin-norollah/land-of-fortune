import { ApiProperty } from '@nestjs/swagger';
import { MapTiles } from './mapTileData.model';
import { IsNotEmpty, Min, IsNumber } from 'class-validator';

export enum MapTileCode {
  NONE = 'no',
  DESERT = 'de',
  FOREST1 = 'fo1',
  FOREST2 = 'fo2',
  FOREST3 = 'fo3',
  FOREST4 = 'fo4',
  FOREST5 = 'fo5',
  FOREST6 = 'fo6',
  FOREST7 = 'fo7',
  FOREST8 = 'fo8',
  FOREST9 = 'fo9',
  FOREST10 = 'fo10',
  FOREST11 = 'fo11',
  LAND = 'la',
  MOUNTAIN1 = 'mo1',
  MOUNTAIN2 = 'mo2',
  MOUNTAIN3 = 'mo3',
  MOUNTAIN4 = 'mo4',
  MOUNTAIN5 = 'mo5',
  MOUNTAIN6 = 'mo6',
  MOUNTAIN7 = 'mo7',
  MOUNTAIN8 = 'mo8',
  SEA1 = 'se1',
  SEA2 = 'se2',
  SEA3 = 'se3',
  VILLAGE1 = 'vi1',
  VILLAGE2 = 'vi2',
  CITY1 = 'ci1',
  CITY2 = 'ci2',
  CITY3 = 'ci3',
  CITY4 = 'ci4',
}

export type MapConquerTypes = 'none' | 'forestry' | 'mining' | 'agriculture' | 'fishing' | 'fortress' | 'village';

export class GetMapDataDTO {
  @ApiProperty()
  @IsNotEmpty()
  @Min(1)
  @IsNumber()
  mapId: number;

  @ApiProperty()
  @IsNotEmpty()
  coordinates: string[];
}

export interface IUpdateMap {
  title?: string;
  active?: boolean;
  nextCoordinate?: string;
  radius?: number;
  maxRadius?: number;
}

export class MapCoordinate {
  @ApiProperty()
  x: number;
  @ApiProperty()
  y: number;

  constructor(value: string) {
    const split = value.split(',');
    this.x = +split[0];
    this.y = +split[1];
  }

  convertToString() {
    return `${this.x},${this.y}`;
  }
}

export class MapBlocksWithDecodedTiles {
  coordinate: string;
  mapId: number;
  tiles: MapTiles[];

  constructor(coordinate: MapCoordinate | string) {
    if (typeof coordinate === 'string') {
      this.coordinate = coordinate;
    } else {
      this.coordinate = coordinate.convertToString();
    }
  }
}

export class MapBlocksWithEncodedTiles {
  coordinate: string;
  mapId: number;
  tiles: Uint8Array;

  constructor(coordinate: MapCoordinate | string) {
    if (typeof coordinate === 'string') {
      this.coordinate = coordinate;
    } else {
      this.coordinate = coordinate.convertToString();
    }
  }
}

export class MapBlockCompressed {
  c: string;
  t: number[];
}
