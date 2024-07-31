import { ApiProperty } from '@nestjs/swagger';
import { People } from '@prisma/client';

export class CreateVillageAttackDto {
  time: Date;
  claim: boolean;
  report: string;
  srcVillageId: number;
  destVillageId: number;
}

export class BodyVillageAttackPeopleDto {
  @ApiProperty()
  num: number;
  @ApiProperty()
  peopleId: number;
}

export class BodyVillageAttackDto {
  @ApiProperty({ type: [BodyVillageAttackPeopleDto] })
  agents: BodyVillageAttackPeopleDto[];
  @ApiProperty()
  srcVillageId: number;
  @ApiProperty()
  destVillageId: number;
}

export class VillageAttackWithPeople {
  id: number;
  time: Date;
  claim: boolean;
  report: string;
  srcVillageId: number;
  destVillageId: number;
  createAt: Date;
  villagePeopleAttack: VillagePeopleAttackWithPeople[];
}

export class VillagePeopleAttackWithPeople {
  id: number;
  num: number;
  peopleId: number;
  villageAttackId: number;
  people: People;
}
