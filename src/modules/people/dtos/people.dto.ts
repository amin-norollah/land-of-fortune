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
  endAt: Date;
  @ApiProperty()
  updatedAt: Date;
  @ApiProperty()
  peopleId: number;
  @ApiProperty()
  peopleTypeId: number;
  @ApiProperty()
  num: number;
}

export class GetPeopleWithQueueDTO {
  @ApiProperty()
  id: number;
  @ApiProperty()
  amount: number;
  @ApiProperty()
  block: number;
  @ApiProperty()
  rate: number;
  @ApiProperty()
  updatedAt: Date;
  @ApiProperty()
  peopleTypesId: number;
  @ApiProperty()
  villageId: number;
  @ApiProperty()
  queue: PeopleQueueDTO[];
}
