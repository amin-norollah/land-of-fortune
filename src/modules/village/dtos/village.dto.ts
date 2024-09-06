import { People } from '@prisma/client';
import { IsNotEmpty, IsNumber, Length, Min } from 'class-validator';
import { BuildingsWithUpdateRequests } from 'src/modules/buildings/models/building.model';
import { MapCoordinate } from 'src/modules/map/models/map.model';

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
  @Length(1, 20)
  title: string;

  @IsNotEmpty()
  @IsNumber()
  @Min(1)
  mapId: number;

  @IsNotEmpty()
  coordinate: MapCoordinate;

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
