export class CreateTileUpgradeDto {
  mapId: number;
  coordinate: string;
  tileId: number;
  userId: string;
  type: string;
  finishAt: Date;
  benefitsId: number;
}
