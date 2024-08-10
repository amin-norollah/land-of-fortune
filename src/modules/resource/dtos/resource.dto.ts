import { ApiProperty } from '@nestjs/swagger';

export class CreateResourceDto {
  amount: number;
  rate: number;
  maximum: number;
  updatedAt: Date;
  usersId: string;
}

export class CreateTradeDto {
  @ApiProperty()
  type: 'buy' | 'sell';
  @ApiProperty()
  resourceId: number;
  @ApiProperty()
  resourceTypeName: string;
  @ApiProperty()
  numBuckets: number;
}
