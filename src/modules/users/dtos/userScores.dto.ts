export class CreateUserScoresDto {
  rank: number;
  attack: number;
  defense: number;
  usersId: string;
}

export class UpdateUserScoresDto {
  rank?: number;
  attack?: number;
  defense?: number;
}
