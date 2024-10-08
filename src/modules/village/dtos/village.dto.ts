import { People } from '@prisma/client';
import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsNumber, Length, Min } from 'class-validator';
import { BuildingsWithUpdateRequests } from 'src/modules/buildings/models/building.model';

export class CreateVillageDto {
  title: string;
  mapId: number;
  coordinate: string;
  tileId: number;
  capital: boolean;
  level: number;
  defense: number;
  traps: number;
  peopleRate: number;
  maxPeople: number;
  usersConfigId: number;
}

export class InputCreateVillageDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @Length(1, 20)
  title: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @IsNumber()
  @Min(1)
  mapId: number;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @Length(1, 20)
  coordinate: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsNumber()
  @Min(1)
  tileId: number;
}

export class VillageWithPeople {
  id: number;
  mapId: number;
  coordinate: string;
  tileId: number;
  title: string;
  capital: boolean;
  level: number;
  defense: number;
  traps: number;
  peopleRate: number;
  maxPeople: number;
  createdAt: Date;
  usersConfigId: number;
  people: People[];
}

export class VillageWithBuildingAndPeople {
  id: number;
  mapId: number;
  coordinate: string;
  tileId: number;
  title: string;
  capital: boolean;
  level: number;
  defense: number;
  traps: number;
  peopleRate: number;
  maxPeople: number;
  createdAt: Date;
  usersConfigId: number;
  buildings: BuildingsWithUpdateRequests[];
  people: People[];
}
