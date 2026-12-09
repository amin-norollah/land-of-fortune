import { SignupSourceType, UserConfig, UserSecret, UserTelegram } from '@prisma/client';

export class UserWithAuthToken {
  id: string;
  type: SignupSourceType;
  status: boolean;
  verify: boolean;
  email: string | null;
  password: string | null;
  createdAt: Date;
  secret?: UserSecret | null;
  userConfig?: UserConfig | null;
  userTelegram?: UserTelegram | null;
}

export class CreateUserDto {
  sourceType: SignupSourceType;
  telId?: string;
  telPremium?: boolean;
  username?: string;
  email?: string;
  verifyEmail?: boolean;
  password?: string;
}
