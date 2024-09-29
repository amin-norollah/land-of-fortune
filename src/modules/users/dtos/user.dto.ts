import { UserSecret } from '@prisma/client';

export class UserWithAuthToken {
  id: string;
  status: boolean;
  telegramId: string;
  telegramQueryId: string;
  username: string;
  password: string;
  createdAt: Date;
  secret?: UserSecret;
}

export class CreateUserDto {
  status: boolean;
  telegramId: string;
  telegramQueryId: string;
  username: string;
}
