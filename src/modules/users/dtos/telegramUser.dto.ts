import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsString, ValidateNested, Length, IsOptional } from 'class-validator';

export class TelegramUserDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  @Length(1, 20)
  id: string;

  @ApiProperty()
  @IsOptional()
  @IsBoolean()
  is_bot?: boolean;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  @Length(1, 20)
  first_name: string;

  @ApiProperty()
  @IsOptional()
  @IsString()
  @Length(1, 20)
  last_name?: string;

  @ApiProperty()
  @IsOptional()
  @IsString()
  @Length(1, 20)
  username?: string;

  @ApiProperty()
  @IsOptional()
  @IsString()
  @Length(1, 5)
  language_code?: string;

  @ApiProperty()
  @IsOptional()
  @IsBoolean()
  is_premium?: boolean;

  @ApiProperty()
  @IsOptional()
  @IsBoolean()
  allows_write_to_pm?: boolean;
}

export class TelegramWebAppDataDto {
  @ApiProperty()
  @IsOptional()
  @IsString()
  @Length(1, 20)
  query_id?: string;

  @ApiProperty()
  @IsOptional()
  @IsString()
  @Length(1, 20)
  chat_instance?: string;

  @ApiProperty()
  @IsOptional()
  @IsString()
  @Length(1, 20)
  start_param?: string;

  @ApiProperty()
  @IsOptional()
  @IsString()
  @Length(1, 12)
  chat_type?: 'sender' | 'private' | 'group' | 'supergroup' | 'channel';

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  @Length(1, 20)
  auth_date: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  hash: string;

  @ApiProperty()
  @ValidateNested()
  @IsNotEmpty()
  user: TelegramUserDto;
}
