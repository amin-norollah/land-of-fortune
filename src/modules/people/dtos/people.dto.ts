import { ApiProperty } from '@nestjs/swagger';

export class CreateNewPeopleDTO {
  @ApiProperty()
  villageId: number;
  @ApiProperty()
  peopleId: number;
  @ApiProperty()
  peopleTypeId: number;
  @ApiProperty()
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
  villageId: number;
  @ApiProperty()
  peopleId: number;
  @ApiProperty()
  num: number;
}
