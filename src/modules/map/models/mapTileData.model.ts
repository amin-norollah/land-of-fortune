import { MapTileCode } from './map.model';

export class MapExtraVillageData {
  id: number;
  capital: boolean;
  level: number;
  title: string;
}
export class MapExtraResourceData {
  typeId: number;
  rate: number;
}
export class MapExtraConquerData {
  userConfigId: number;
  color: string;
}

export class MapExtraData {
  village?: MapExtraVillageData;
  resource?: MapExtraResourceData[];
  conquer?: MapExtraConquerData;
}

export class MapTiles {
  id?: number;
  code: MapTileCode;
  extra?: MapExtraData;
}

export class MapBlockTiles {
  tiles: MapTiles[];
}
