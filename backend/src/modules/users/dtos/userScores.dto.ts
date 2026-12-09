export class CreateUserScoresDto {
  rank: number;
  attack: number;
  defense: number;
  usersConfigId: number;
}

export class UpdateUserScoresDto {
  rank?: number;
  attack?: number;
  defense?: number;
  count?: number;
}
