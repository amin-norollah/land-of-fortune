export class MapExtraVillageData {
  id: number;
  capital: boolean;
  level: number;
  title: string;

  constructor(id: number, capital: boolean, level: number, title: string) {
    this.id = id;
    this.capital = capital;
    this.level = level;
    this.title = title;
  }
}
export class MapExtraResourceData {
  typeId: number;
  rate: number;
}
export class MapExtraConquerData {
  userConfigId: number;
  type: string;
  color: string;
}
export class MapExtraPropertiesData {
  userConfigId: number;
  type: string;
  value: number;
}

export class MapExtraData {
  properties?: MapExtraPropertiesData[];
  village?: MapExtraVillageData;
  resource?: MapExtraResourceData[];
  conquer?: MapExtraConquerData;
}

export class MapTiles {
  id?: number;
  code: string;
  extra?: MapExtraData;
}

export class MapBlockTiles {
  tiles: MapTiles[];
}
