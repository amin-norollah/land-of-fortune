import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, Length, IsOptional } from 'class-validator';
import { UserPrefix } from 'src/shared/types/userPrefix.type';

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
  @Length(1, 20)
  prefix?: UserPrefix;

  @ApiProperty()
  @IsString()
  @Length(1, 20)
  name?: string;

  @ApiProperty()
  @IsString()
  @Length(1, 20)
  image?: string;

  @ApiProperty()
  @IsString()
  @Length(1, 20)
  lang?: string;

  @ApiProperty()
  @IsString()
  @Length(1, 20)
  color?: string;
}
