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
  level: number;
  buildingTypeId: number;
  villageId: number;
  buildingUpdate?: BuildingUpdate;
}
