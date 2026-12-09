import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, Min, IsNumber } from 'class-validator';

export class CreateNewPeopleDTO {
  @ApiProperty()
  @IsNotEmpty()
  @Min(1)
  @IsNumber()
  villageId: number;

  @ApiProperty()
  @IsNotEmpty()
  @Min(1)
  @IsNumber()
  peopleId: number;

  @ApiProperty()
  @IsNotEmpty()
  @Min(1)
  @IsNumber()
  peopleTypeId: number;

  @ApiProperty()
  @IsNotEmpty()
  @Min(1)
  @IsNumber()
  num: number;
}

export class CreateNewSettlerDTO {
  @ApiProperty()
  @IsNotEmpty()
  @Min(1)
  @IsNumber()
  villageId: number;
}

export class DismissedUnitsDTO {
  @ApiProperty()
  @IsNotEmpty()
  @Min(1)
  @IsNumber()
  villageId: number;

  @ApiProperty()
  @IsNotEmpty()
  @Min(1)
  @IsNumber()
  peopleId: number;

  @ApiProperty()
  @IsNotEmpty()
  @Min(1)
  @IsNumber()
  num: number;
}
