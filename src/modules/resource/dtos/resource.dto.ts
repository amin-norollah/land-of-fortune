import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, Min } from 'class-validator';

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
  type: 'buy' | 'sell';

  @ApiProperty()
  @IsNotEmpty()
  @Min(1)
  @IsNumber()
  resourceId: number;

  @ApiProperty()
  @IsNotEmpty()
  resourceTypeName: string;

  @ApiProperty()
  @IsNotEmpty()
  @Min(1)
  @IsNumber()
  numBuckets: number;
}
