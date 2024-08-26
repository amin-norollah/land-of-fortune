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

export class PeopleQueueDTO {
  @ApiProperty()
  num: number;
  @ApiProperty()
  createdAt: Date;
}

export class GetPeopleWithQueueDTO {
  @ApiProperty()
  id: number;
  @ApiProperty()
  amount: number;
  @ApiProperty()
  block: number;
  @ApiProperty()
  updatedAt: Date;
  @ApiProperty()
  peopleTypesId: number;
  @ApiProperty()
  villageId: number;
  @ApiProperty()
  queue?: PeopleQueueDTO;
}

export class CreateNewSettlerDTO {
  @ApiProperty()
  @IsNotEmpty()
  @Min(1)
  @IsNumber()
  villageId: number;
}

export class GetSettlerWithQueueDTO {
  @ApiProperty()
  id: number;
  @ApiProperty()
  amount: number;
  @ApiProperty()
  block: number;
  @ApiProperty()
  updatedAt: Date;
  @ApiProperty()
  peopleTypesId: number;
  @ApiProperty()
  villageId: number;
  @ApiProperty()
  queue?: PeopleQueueDTO;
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
