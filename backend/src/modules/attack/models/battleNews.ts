export enum BattleNewsType {
  'ca',
  'ra-s',
  'ra-f',
  'ro-k',
  'ro-s',
  'ro-f',
}

export class UserProfile {
  prefix: string;
  image: string;
  name: string;
  village?: string;
}

export class BattleNewsDetails {
  profile: UserProfile;
  messageType: BattleNewsType;
  messageData?: number;
}
