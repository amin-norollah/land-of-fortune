import { ApiProperty } from '@nestjs/swagger';
import { MapTiles } from './mapTileData.model';

export type MapTileCode =
  | 'no'
  | 'de'
  | 'fo1'
  | 'fo2'
  | 'fo3'
  | 'fo4'
  | 'fo5'
  | 'fo6'
  | 'fo7'
  | 'fo8'
  | 'fo9'
  | 'fo10'
  | 'fo11'
  | 'la'
  | 'mo1'
  | 'mo2'
  | 'mo3'
  | 'mo4'
  | 'mo5'
  | 'mo6'
  | 'mo7'
  | 'mo8'
  | 'se1'
  | 'se2'
  | 'se3'
  | 'vi1'
  | 'vi2'
  | 'ci1'
  | 'ci2'
  | 'ci3'
  | 'ci4';

export class GetMapDataDTO {
  mapId: number;
  coordinates: MapCoordinate[];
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
  tiles: Buffer;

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
  t: Buffer;
}
