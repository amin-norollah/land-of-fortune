import { SquadPolicy } from '@prisma/client';
import { IsInt, IsOptional, IsString, MaxLength, Min, IsNotEmpty } from 'class-validator';

export class SquadList {
  id: number;
  name: string;
  private: boolean;
  rank: number;
  memberCount: number;
}

export class GetSquadListDto {
  @IsOptional()
  @IsString()
  @MaxLength(20)
  searchPhrase?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number;
}

export class SquadWithPolicies {
  id: number;
  name: string;
  private: boolean;
  rank: number;
  memberCount: number;
  SquadPolicy: SquadPolicy[];
}

export class CreateSquadMessage {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  message: string;
}
