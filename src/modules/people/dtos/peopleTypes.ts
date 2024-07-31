import { PeopleFixTypes } from 'src/shared/types/peopleTypes.type';

export interface PeopleTypes {
  id: number;
  name: PeopleFixTypes;
  type: boolean;
  factor: number;
  attack: number;
  defense: number;
  speed: number;
  time: number;
  food: number;
}
