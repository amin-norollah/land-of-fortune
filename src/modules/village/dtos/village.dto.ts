import { People } from '@prisma/client';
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
  usersId: string;
}

export class InputCreateVillageDto {
  title: string;
  mapId: number;
  coordinate: MapCoordinate;
  tileId: number;
}

export class VillageWithPeople {
  id: number;
  title: string;
  level: number;
  defense: number;
  traps: number;
  peopleRate: number;
  maxPeople: number;
  coordinate: string;
  createdAt: Date;
  usersId: string;
  people: People[];
}

export class VillageWithBuildingAndPeople {
  id: number;
  title: string;
  level: number;
  defense: number;
  traps: number;
  peopleRate: number;
  maxPeople: number;
  coordinate: string;
  createdAt: Date;
  usersId: string;
  buildings: BuildingsWithUpdateRequests[];
  people: People[];
}
