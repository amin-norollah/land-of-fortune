import { ApiProperty } from '@nestjs/swagger';
import { BuildingUpdate } from '@prisma/client';

export class CreateBuildingUpdateDto {
  @ApiProperty()
  vilId: number;
  @ApiProperty()
  buildingId: number;
}

export class BuildingsWithUpdateRequests {
  id: number;
  mode: boolean;
  level: number;
  buildingTypeId: number;
  villageId: number;
  buildingUpdate?: BuildingUpdate;
}
