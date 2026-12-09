import { AttackType } from '@prisma/client';

export type BattleResultType = 'captured' | 'destroyed' | 'raided' | 'failed';

export interface BattleScores {
  attack: number;
  defense: number;
}

export interface LootItem {
  amount: number;
  resourceTypesId: number;
}

export interface CapturedPerson {
  num: number;
  peopleTypeId: number;
}

export interface DeadPerson {
  num: number;
  peopleTypeId: number;
}

export class PeopleInvolved {
  num: number;
  peopleId: number;
  peopleTypeId: number;
}

export class Address {
  mapId: number;
  blockCo: string;
  tileId: number;
}

export class Attacker {
  coins?: number;
  loots?: LootItem[];
  captives?: CapturedPerson[];
  dead?: DeadPerson[];
}

export class Defender {
  captives?: CapturedPerson[];
  dead?: DeadPerson[];
}

export class BattleReportDetails {
  type: AttackType;
  srcVillageId: number;
  desVillageId?: number;
  srcAddress: Address;
  desAddress: Address;
  peopleInvolved: PeopleInvolved[];

  result: BattleResultType;
  scores: BattleScores;
  attacker: Attacker;
  defender?: Defender;
}
