export enum MapTileCode {
  NONE = 'no',
  DESERT = 'de',
  FOREST1 = 'fo1',
  FOREST2 = 'fo2',
  FOREST3 = 'fo3',
  FOREST4 = 'fo4',
  FOREST5 = 'fo5',
  FOREST6 = 'fo6',
  FOREST7 = 'fo7',
  FOREST8 = 'fo8',
  FOREST9 = 'fo9',
  FOREST10 = 'fo10',
  FOREST11 = 'fo11',
  LAND = 'la',
  MOUNTAIN1 = 'mo1',
  MOUNTAIN2 = 'mo2',
  MOUNTAIN3 = 'mo3',
  MOUNTAIN4 = 'mo4',
  MOUNTAIN5 = 'mo5',
  MOUNTAIN6 = 'mo6',
  MOUNTAIN7 = 'mo7',
  MOUNTAIN8 = 'mo8',
  SEA1 = 'se1',
  SEA2 = 'se2',
  SEA3 = 'se3',
  VILLAGE1 = 'vi1',
  VILLAGE2 = 'vi2',
  CITY1 = 'ci1',
  CITY2 = 'ci2',
  CITY3 = 'ci3',
  CITY4 = 'ci4',
}

export type MapConquerTypes =
  | 'none'
  | 'forestry'
  | 'mining'
  | 'agriculture'
  | 'fishing'
  | 'fortress'
  | 'strong-fortress'
  | 'village';

export type MapTileUpgradeTypes = 'forestry' | 'mining' | 'agriculture' | 'fishing' | 'fortress' | 'strong-fortress';
