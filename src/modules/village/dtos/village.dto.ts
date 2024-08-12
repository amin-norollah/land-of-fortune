import { People } from '@prisma/client';
import { BuildingsWithUpdateRequests } from 'src/modules/buildings/models/building.model';

export class CreateVillageDto {
  title: string;
  level: number;
  defense: number;
  traps: number;
  maxPeople: number;
  coordinate: string;
  createdAt: Date;
  usersId: string;
}

export class UpdateVillageDto {
  title?: string;
  level?: number;
  defense?: number;
}

export class VillageWithPeople {
  id: number;
  title: string;
  level: number;
  defense: number;
  traps: number;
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
  coordinate: string;
  createdAt: Date;
  usersId: string;
  buildings: BuildingsWithUpdateRequests[];
  people: People[];
}
