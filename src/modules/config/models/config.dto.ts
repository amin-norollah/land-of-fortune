import { BuildingFixTypes } from 'src/shared/types/buildingTypes.type';
import { ConfigFixTypes } from 'src/shared/types/configTypes.type';
import { PeopleFixTypes } from 'src/shared/types/peopleTypes.type';

export class ResponsePeopleTypesDto {
  id: number;
  na: PeopleFixTypes;
  ty: boolean;
  fa: number;
  at: number;
  de: number;
  sp: number;
  ti: number;
  fo: number;
}

export class ResponsePeopleReqsDto {
  id: number;
  val: number;
  typ: ConfigFixTypes;
  pTId: number;
  rTId?: number;
  bTId?: number;
}

export class ResponseBuildingTypesDto {
  id: number;
  na: BuildingFixTypes;
  ti: number;
}

export class ResponseBuildingGiftsDto {
  id: number;
  va: number;
  typ: ConfigFixTypes;
  bTId: number;
  rTId?: number;
  pTId?: number;
}

export class ResponseBuildingReqsDto {
  id: number;
  va: number;
  typ: ConfigFixTypes;
  bTId: number;
  rTId?: number;
  pTId?: number;
}

export class ResponseMapTileUpgradeBenefitsDto {
  id: number;
  na: string;
  fa: number;
  mi: number;
  pr: number;
  ti: number;
}
