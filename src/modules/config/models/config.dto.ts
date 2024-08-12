import { BuildingFixTypes } from 'src/shared/types/buildingTypes.type';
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
  pTId: number;
  rTId?: number;
  bTId?: number;
}

export class ResponseBuildingTypesDto {
  id: number;
  na: BuildingFixTypes;
  fa: number;
  ti: number;
}

export class ResponseBuildingGiftsDto {
  id: number;
  va: number;
  bTId: number;
  rTId?: number;
  pTId?: number;
}

export class ResponseBuildingReqsDto {
  id: number;
  va: number;
  bTId: number;
  rTId?: number;
  pTId?: number;
}
