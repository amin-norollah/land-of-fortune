import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty } from 'class-validator';
import { UserPrefix } from 'src/shared/types/userPrefix.type';

export class CreateInputUserConfigDto {
  @ApiProperty()
  @IsNotEmpty()
  name: string;
  @ApiProperty()
  @IsNotEmpty()
  image: string;
  @ApiProperty()
  @IsNotEmpty()
  lang: string;
  @ApiProperty()
  @IsNotEmpty()
  prefix: string;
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
  prefix?: UserPrefix;
  @ApiProperty()
  name?: string;
  @ApiProperty()
  image?: string;
  @ApiProperty()
  lang?: string;
  @ApiProperty()
  color?: string;
}
