import { People } from '@prisma/client';

export class CreateVillageDto {
  title: string;
  level: number;
  defense: number;
  traps: number;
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
