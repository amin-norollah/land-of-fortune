export class CreateFriendRefDto {
  rate: number;
  usersConfigId: number;
  refUsersConfigId: number;
}

export class GetFriendRefDto {
  name: string;
  image: string;
  rate: number;
  level: number;
}
