import { UserConfig, UserSecret } from '@prisma/client';

export class UserWithAuthToken {
  id: string;
  status: boolean;
  telId: string;
  telPremium: boolean;
  username: string;
  password: string | null;
  createdAt: Date;
  secret?: UserSecret | null;
  userConfig?: UserConfig | null;
}

export class CreateUserDto {
  status: boolean;
  telId: string;
  telPremium: boolean;
  username: string;
}
