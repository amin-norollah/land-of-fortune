import { People } from '@prisma/client';
import { BuildingsWithUpdateRequests } from 'src/modules/buildings/models/building.model';

export class CreateVillageDto {
  title: string;
  capital: boolean;
  level: number;
  defense: number;
  traps: number;
  peopleRate: number;
  maxPeople: number;
  coordinate: string;
  createdAt: Date;
  usersId: string;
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
