export class BattleReport {
  scores: BattleScores;
  attacker: {
    coins: number;
    loots: LootItem[];
    captives: CapturedPerson[];
    dead: DeadPerson[];
  };
  defender: {
    captives: CapturedPerson[];
    dead: DeadPerson[];
  };
}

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
