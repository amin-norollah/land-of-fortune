import { ApiProperty } from '@nestjs/swagger';
import { BuildingUpdate } from '@prisma/client';
import { IsNotEmpty, Min, IsNumber, IsBoolean } from 'class-validator';

export class CreateBuildingUpdateDto {
  @ApiProperty()
  @IsNotEmpty()
  @Min(1)
  @IsNumber()
  vilId: number;

  @ApiProperty()
  @IsNotEmpty()
  @Min(1)
  @IsNumber()
  buildingId: number;
}

export class ClaimUpdateDto {
  @ApiProperty()
  @IsBoolean()
  purchase: boolean;

  @ApiProperty()
  @IsNotEmpty()
  @Min(1)
  @IsNumber()
  vilId: number;
}

export class BuildingsWithUpdateRequests {
  id: number;
  level: number;
  buildingTypeId: number;
  villageId: number;
  buildingUpdate?: BuildingUpdate | null;
  isUpdated?: boolean;
}
