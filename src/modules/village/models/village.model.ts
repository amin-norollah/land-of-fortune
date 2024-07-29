import { ApiProperty } from '@nestjs/swagger';
import { MapCoordinate } from '../../map/models/map.model';

export class MapVillage {
  @ApiProperty()
  id: number;
  @ApiProperty()
  name: string;
  @ApiProperty()
  level: number;
  @ApiProperty()
  coordinate: MapCoordinate;
}
