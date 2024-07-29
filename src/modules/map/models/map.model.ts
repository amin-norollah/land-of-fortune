import { ApiProperty } from '@nestjs/swagger';
import { Resources } from '../../resource/models/resource.model';

export type MapItemCode =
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
}

export class MapItemList {
  @ApiProperty()
  id: number;
  @ApiProperty()
  code: MapItemCode;
  @ApiProperty()
  extra?: string;
}

export class MapItem extends MapItemList {
  @ApiProperty()
  resources: Resources;
}

export class MapBlock {
  @ApiProperty()
  id: number;
  @ApiProperty()
  coordinate: MapCoordinate;
  @ApiProperty()
  items: MapItemList[];
}

export class MapBlockCompressed {
  id: number;
  c: string;
  i: {
    id: number;
    c: MapItemCode;
    e?: string;
  }[];
}
