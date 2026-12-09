import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsString, ValidateNested, IsOptional, MaxLength } from 'class-validator';

export class TelegramUserDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  id: string;

  @ApiProperty()
  @IsOptional()
  @IsBoolean()
  is_bot?: boolean;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  first_name: string;

  @ApiProperty()
  @IsOptional()
  @IsString()
  last_name?: string;

  @ApiProperty()
  @IsOptional()
  @IsString()
  username?: string;

  @ApiProperty()
  @IsOptional()
  @IsString()
  @MaxLength(8)
  language_code?: string;

  @ApiProperty()
  @IsOptional()
  @IsBoolean()
  is_premium?: boolean;

  @ApiProperty()
  @IsOptional()
  @IsBoolean()
  allows_write_to_pm?: boolean;

  @ApiProperty()
  @IsOptional()
  @IsString()
  photo_url?: boolean;
}

export class TelegramWebAppDataDto {
  @ApiProperty()
  @IsOptional()
  @IsString()
  query_id?: string;

  @ApiProperty()
  @IsOptional()
  @IsString()
  chat_instance?: string;

  @ApiProperty()
  @IsOptional()
  @IsString()
  @MaxLength(20)
  start_param?: string;

  @ApiProperty()
  @IsOptional()
  @IsString()
  chat_type?: 'sender' | 'private' | 'group' | 'supergroup' | 'channel';

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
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
