import { ApiProperty } from '@nestjs/swagger';
import { People } from '@prisma/client';
import { IsNotEmpty, IsNumber, Min, ValidateNested } from 'class-validator';

export class CreateVillageAttackDto {
  time: Date;
  claim: boolean;
  report: string;
  srcVillageId: number;
  destVillageId: number;
}

export class BodyVillageAttackPeopleDto {
  @ApiProperty()
  @IsNotEmpty()
  @Min(1)
  @IsNumber()
  num: number;

  @ApiProperty()
  @IsNotEmpty()
  @Min(1)
  @IsNumber()
  peopleId: number;
}

export class BodyVillageAttackDto {
  @ApiProperty({ type: [BodyVillageAttackPeopleDto] })
  @IsNotEmpty()
  @ValidateNested()
  agents: BodyVillageAttackPeopleDto[];

  @ApiProperty()
  @IsNotEmpty()
  @IsNumber()
  srcVillageId: number;

  @ApiProperty()
  @IsNotEmpty()
  @IsNumber()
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
