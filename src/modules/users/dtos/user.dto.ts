import { UserSecret } from '@prisma/client';

export class UserWithAuthToken {
  id: string;
  status: boolean;
  telId: string;
  telPremium: boolean;
  username: string;
  password: string;
  createdAt: Date;
  secret?: UserSecret;
}

export class CreateUserDto {
  status: boolean;
  telId: string;
  telPremium: boolean;
  username: string;
}
