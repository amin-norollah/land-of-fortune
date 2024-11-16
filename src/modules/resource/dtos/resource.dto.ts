import { ApiProperty } from '@nestjs/swagger';
import { ResourceConsumption } from '@prisma/client';
import { IsNotEmpty, IsString, IsNumber, Min, Length, IsBoolean } from 'class-validator';

export class ResourceWithConsumption {
  id: number;
  amount: number;
  rate: number;
  maximum: number;
  price: number;
  updatedAt: Date;
  resourceTypesId: number;
  usersConfigId: number;
  consumption?: ResourceConsumption | null;
  consumptionId?: number | null;
}

export class ResourceToFrontEnd {
  id: number;
  amount: number;
  rate: number;
  maximum: number;
  price: number;
  updatedAt: Date;
  resourceTypesId: number;
  resourceTypesName: string;
  consumption?: number;
}

export class CreateResourceDto {
  amount: number;
  rate: number;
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

export class ManageBankDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  type: 'deposit' | 'withdrawal';

  @ApiProperty()
  @IsBoolean()
  complete: boolean;

  @ApiProperty()
  @IsNotEmpty()
  @Min(1)
  @IsNumber()
  amount: number;
}
