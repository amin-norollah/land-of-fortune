import { ApiProperty } from '@nestjs/swagger';

export class TelegramWebAppDataDto {
  @ApiProperty()
  query_id?: string;
  @ApiProperty()
  chat_instance?: string;
  @ApiProperty()
  chat_type?: string;
  @ApiProperty()
  auth_date: string;
  @ApiProperty()
  hash: string;
  @ApiProperty()
  user: {
    id: bigint;
    first_name: string;
    last_name: string;
    username: string;
    language_code: string;
    allows_write_to_pm: boolean;
  };
}
