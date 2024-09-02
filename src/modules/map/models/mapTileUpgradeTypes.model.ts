import { MapTileUpgradeTypes } from 'src/shared/types/mapTypes.type';

export class MapTileUpgradeBenefits {
  id: number;
  name: MapTileUpgradeTypes;
  factor: number;
  min: number;
  price: number;
  time: number;
}
