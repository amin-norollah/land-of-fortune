import { ConfigFixTypes } from 'src/shared/types/configTypes.type';

export interface IBuildingGifts {
  id: number;
  value: number;
  type: ConfigFixTypes;
  buildingTypesId: number;
  resourceTypesId: number;
  peopleTypesId: number;
}
