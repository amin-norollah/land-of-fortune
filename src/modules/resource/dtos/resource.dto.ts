import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, IsNumber, Min, Length } from 'class-validator';

export class CreateResourceDto {
  amount: number;
  rate: number;
  consume: number | null;
  maximum: number;
  updatedAt: Date;
  usersConfigId: number;
}

export class CreateTradeDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  type: 'buy' | 'sell';

  @ApiProperty()
  @IsNotEmpty()
  @Min(1)
  @IsNumber()
  resourceId: number;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  @Length(1, 20)
  resourceTypeName: string;

  @ApiProperty()
  @IsNotEmpty()
  @Min(1)
  @IsNumber()
  numBuckets: number;
}
