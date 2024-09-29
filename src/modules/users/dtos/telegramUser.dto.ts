import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, ValidateNested } from 'class-validator';

export class TelegramUSerDto {
  @IsNotEmpty()
  id: string;

  @IsNotEmpty()
  first_name: string;

  @IsNotEmpty()
  last_name: string;

  @IsNotEmpty()
  username: string;

  @IsNotEmpty()
  language_code: string;

  @IsNotEmpty()
  allows_write_to_pm: boolean;
}

export class TelegramWebAppDataDto {
  @ApiProperty()
  query_id?: string;

  @ApiProperty()
  chat_instance?: string;

  @ApiProperty()
  chat_type?: string;

  @ApiProperty()
  @IsNotEmpty()
  auth_date: string;

  @ApiProperty()
  @IsNotEmpty()
  hash: string;

  @ApiProperty()
  @ValidateNested()
  user: TelegramUSerDto;
}
