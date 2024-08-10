import { ApiProperty } from '@nestjs/swagger';

export type MapTileCode =
  | 'fa1'
  | 'fa2'
  | 'fa3'
  | 'fa4'
  | 'fa5'
  | 'la'
  | 'mo1'
  | 'mo2'
  | 'mo3'
  | 'se0'
  | 'se1'
  | 'se2'
  | 'se3'
  | 'se4'
  | 'se5'
  | 'se6'
  | 'vi';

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

  // tonString() {
  //   console.log('dd', this.x);
  //   return `${this.x},${this.y}`;
  // }
}

export class MapTiles {
  @ApiProperty()
  id?: number;
  @ApiProperty()
  coordinate: MapCoordinate;
  @ApiProperty()
  code: MapTileCode;
  @ApiProperty()
  extra?: string;
  @ApiProperty()
  mapTileResources: MapTileResources[];
}

export class MapBlocksWithTiles {
  @ApiProperty()
  id: number;
  @ApiProperty()
  coordinate: MapCoordinate;
  @ApiProperty()
  mapId: number;
  @ApiProperty()
  mapTiles: MapTiles[];

  constructor(coordinate: MapCoordinate) {
    this.coordinate = coordinate;
    this.mapTiles = [];
  }
}

export class MapTileResources {
  @ApiProperty()
  id?: number;
  @ApiProperty()
  rate: number;
  @ApiProperty()
  resourceTypeId: number;
  @ApiProperty()
  mapTileId?: number;
}

export class MapBlockCompressed {
  id: number;
  c: string;
  i: {
    id: number;
    c: string;
    co: MapTileCode;
    e?: string;
    r: {
      id: number;
      ra: number;
    }[];
  }[];
}
