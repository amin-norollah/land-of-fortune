import { ApiProperty } from '@nestjs/swagger';
import { AttackType, People } from '@prisma/client';
import { IsNotEmpty, IsNumber, Min, ValidateNested } from 'class-validator';
import { IMapAddress } from 'src/modules/map/models/mapAddress.model';

export class CreateAttackDto {
  finishedAt: Date;
  type: AttackType;
  members: string;
  srcVillageId: number;
  destVillageId?: number;
  srcUserConfigId: number;
  desUserConfigId: number;
  srcAddress: IMapAddress;
  desAddress: IMapAddress;
}

export class BodyAttackPeopleDto {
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

export class BodyAttackDto {
  @ApiProperty({ type: [BodyAttackPeopleDto] })
  @IsNotEmpty()
  @ValidateNested()
  agents: BodyAttackPeopleDto[];

  @ApiProperty()
  @IsNotEmpty()
  type: AttackType;

  @ApiProperty()
  @IsNotEmpty()
  src: {
    villageId: number;
    address: IMapAddress;
    userConfigId: number;
  };

  @ApiProperty()
  @IsNotEmpty()
  des: {
    villageId?: number;
    address: IMapAddress;
    userConfigId: number;
  };
}

// export class Attacks {
//   id: number;
//   type: AttackType;
//   finishedAt: Date;
//   createAt: Date;
//   members: string;
//   srcVillageId: number;
//   destVillageId?: number;
//   srcUserConfigId: number;
//   desUserConfigId: number;
//   srcAddress: IMapAddress;
//   desAddress: IMapAddress;
// }

export class AttackWithPeople {
  id: number;
  type: AttackType;
  finishedAt: Date;
  createAt: Date;
  members: string;
  srcVillageId: number;
  destVillageId?: number;
  srcUserConfigId: number;
  desUserConfigId: number;
  srcAddress: IMapAddress;
  desAddress: IMapAddress;

  attackPeople?: AttackPeopleWithPeople[];
}

export class AttackPeopleWithPeople {
  id: number;
  num: number;
  peopleId: number;
  villageAttackId: number;
  people: People;
}
