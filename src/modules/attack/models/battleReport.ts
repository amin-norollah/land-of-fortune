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
}

export class BattleReportDetails {
  type: string;
  srcVillageId: number;
  desVillageId?: number;
  peopleInvolved: PeopleInvolved[];

  result: battleResultType;
  scores: BattleScores;
  attacker: {
    coins: number;
    loots: LootItem[];
    captives: CapturedPerson[];
    dead: DeadPerson[];
  };
  defender?: {
    captives: CapturedPerson[];
    dead: DeadPerson[];
  };
}

export type battleResultType = 'captured' | 'destroyed' | 'raided' | 'failed';
