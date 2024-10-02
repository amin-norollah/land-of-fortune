import { ApiProperty } from '@nestjs/swagger';
import { MapTiles } from './mapTileData.model';
import { IsNotEmpty, Min, IsNumber } from 'class-validator';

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

  constructor(value: string);
  constructor(x: number, y: number);
  constructor(valueOrX: string | number, y?: number) {
    if (typeof valueOrX === 'string') {
      const split = valueOrX.split(',');
      this.x = +split[0];
      this.y = +split[1];
    } else {
      this.x = valueOrX;
      this.y = y || 0; // Default y to 0 if not provided
    }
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
