import { MapConquerTypes } from 'src/shared/types/mapTypes.type';

export class MapTileUpgradeBenefits {
  id: number;
  name: MapConquerTypes;
  factor: number;
  min: number;
  price: number;
  time: number;
  defense: number;

  constructor() {
    this.factor = 1;
  }
}
