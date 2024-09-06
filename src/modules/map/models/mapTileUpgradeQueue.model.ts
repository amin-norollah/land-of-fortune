export class CreateTileUpgradeDto {
  mapId: number;
  coordinate: string;
  tileId: number;
  userConfigId: number;
  type: string;
  finishAt: Date;
  benefitsId: number;
}
