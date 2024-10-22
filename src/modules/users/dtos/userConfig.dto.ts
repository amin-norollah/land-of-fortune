import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, Length, IsOptional, MaxLength } from 'class-validator';
import { UserPrefix } from 'src/shared/types/userPrefix.type';

export class UserConfigIncluded {
  id: number;
  prefix: string;
  name: string;
  image: string;
  level: number;
  progress: number;
  lang: string;
  color: string;
  happiness: number;
  conquered: number;
  lastTryChance?: Date;
  notification: {
    count: number;
    lastCheck: Date;
  };
  scores: { rank: number; attack: number; defense: number };
}

export class CreateInputUserConfigDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  @Length(1, 20)
  name: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  @Length(1, 20)
  image: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  @Length(1, 20)
  lang: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  @Length(1, 20)
  prefix: string;

  @ApiProperty()
  @IsOptional()
  @IsString()
  refCode?: string;
}

export class CreateUserConfigDto {
  prefix: UserPrefix;
  name: string;
  image: string;
  level: number;
  progress: number;
  lang: string;
  color: string;
  happiness: number;
  conquered: number;
  usersId: string;
}

export class UpdateUserConfigDto {
  @ApiProperty()
  @IsString()
  @IsOptional()
  @MaxLength(20)
  prefix?: UserPrefix;

  @ApiProperty()
  @IsString()
  @IsOptional()
  @MaxLength(20)
  name?: string;

  @ApiProperty()
  @IsString()
  @IsOptional()
  @MaxLength(20)
  image?: string;

  @ApiProperty()
  @IsString()
  @IsOptional()
  @MaxLength(20)
  lang?: string;

  @ApiProperty()
  @IsString()
  @IsOptional()
  @MaxLength(20)
  color?: string;
}
