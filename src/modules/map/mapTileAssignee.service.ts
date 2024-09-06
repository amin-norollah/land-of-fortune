import { Injectable } from '@nestjs/common';

import { MapExtraData, MapExtraResourceData, MapTiles } from './models/mapTileData.model';
import { ResourceService } from '../resource/resource.service';
import { ResourceTypesService } from '../resource/resourceTypes.service';
import { MapTileUpgradeBenefits } from './models/mapTileUpgradeTypes.model';
import { MapNeighborsService } from './mapNeighbors.service';
import { IMapAddress } from './models/mapAddress.model';
import { MapBlocksService } from './mapBlocks.service';
import { MapConquerTypes } from 'src/shared/types/mapTypes.type';
@Injectable()
export class MapTileAssigneeService {
  constructor(
    private readonly resourceService: ResourceService,
    private readonly resourceTypesService: ResourceTypesService,

    private readonly mapBlockService: MapBlocksService,
    private readonly mapNeighborsService: MapNeighborsService
  ) {}

  /**
   * Assigns tile benefits to a user or map tile
   *
   * @param {number} userConfigId - The ID of the user's configuration.
   * @param {MapTileUpgradeBenefits} mapBenefits - The benefits associated with the map tile upgrade.
   * @param {IMapAddress} address - The address of the map tile.
   * @param {MapConquerTypes} type - The type of map tile upgrade.
   * @param {MapExtraResourceData[]} resources - The resources to be assigned.
   */
  async assign(
    userConfigId: number,
    mapBenefits: MapTileUpgradeBenefits,
    mode: 'tile' | 'develop' | 'both',
    address: IMapAddress,
    type: MapConquerTypes,
    resources: MapExtraResourceData[]
  ) {
    //add defense
    if (type.startsWith('outpost')) {
      //first get neighbor tiles
      const blocks = await this.mapNeighborsService.findNeighborsBlocks(address);
      const tiles = this.mapNeighborsService.extractTiles(blocks, address.tileId);

      //add defense to target tile
      tiles.targetTile.extra = this.manageTileProperties(
        tiles.targetTile.extra,
        'add',
        'defense',
        userConfigId,
        mapBenefits.defense
      );

      //add defense to neighbor tiles
      for (const tile of tiles.otherTiles) {
        tile.extra = this.manageTileProperties(tile.extra, 'add', 'defense', userConfigId, mapBenefits.defense);
      }
      //update blocks
      //TODO: I hope all tiles update without any other efforts
      await this.mapBlockService.updateBlockTiles(
        address.mapId,
        address.blockCo,
        blocks.targetBlock.tiles as MapTiles[]
      );
      for (const block of blocks.neighborsBlocks) {
        await this.mapBlockService.updateBlockTiles(block.mapId, block.coordinate, block.tiles as MapTiles[]);
      }
    } else {
      //add resource
      await this.assignResources(userConfigId, mode, type, resources, mapBenefits);
    }
  }

  /**
   * Assigns tile benefits to a user or map tile
   *
   * @param {number} userConfigId - The ID of the user's configuration.
   * @param {MapTileUpgradeBenefits} mapBenefits - The benefits associated with the map tile upgrade.
   * @param {IMapAddress} address - The address of the map tile.
   * @param {MapConquerTypes} type - The type of map tile upgrade.
   * @param {MapExtraResourceData[]} resources - The resources to be assigned.
   */
  async revoke(
    userConfigId: number,
    mapBenefits: MapTileUpgradeBenefits,
    mode: 'tile' | 'develop' | 'both',
    address: IMapAddress,
    type: MapConquerTypes,
    resources: MapExtraResourceData[]
  ) {
    //add defense
    if (type.startsWith('outpost')) {
      //first get neighbor tiles
      const blocks = await this.mapNeighborsService.findNeighborsBlocks(address);
      const tiles = this.mapNeighborsService.extractTiles(blocks, address.tileId);

      //reduce defense to target tile
      tiles.targetTile.extra = this.manageTileProperties(
        tiles.targetTile.extra,
        'sub',
        'defense',
        userConfigId,
        mapBenefits.defense
      );
      //reduce defense to neighbor tiles
      for (const tile of tiles.otherTiles) {
        tile.extra = this.manageTileProperties(tile.extra, 'sub', 'defense', userConfigId, mapBenefits.defense);
      }

      //update blocks
      //TODO: I hope all tiles update without any other efforts
      await this.mapBlockService.updateBlockTiles(address.mapId, address.blockCo, [tiles.targetTile] as MapTiles[]);
      for (const block of blocks.neighborsBlocks) {
        await this.mapBlockService.updateBlockTiles(block.mapId, block.coordinate, block.tiles as MapTiles[]);
      }
    } else {
      //reduce resource
      await this.revokeResources(userConfigId, mode, type, resources, mapBenefits);
    }
  }

  /**
   * Assigns resources to a user for a specific map tile upgrade type.
   *
   * @param {MapConquerTypes} type - The type of map tile upgrade.
   * @param {MapExtraResourceData[]} resources - The resources to be assigned.
   */
  private async assignResources(
    userConfigId: number,
    mode: 'tile' | 'develop' | 'both',
    type: MapConquerTypes,
    resources: MapExtraResourceData[],
    benefits: MapTileUpgradeBenefits
  ) {
    //for types of upgrades that the tile has no resources
    if (resources.length === 0) {
      //if user conquer the empty tile, in first place there is no resource to add
      if (mode !== 'tile') {
        const extraRate = benefits.min;
        switch (type) {
          case 'agriculture':
          case 'fishing':
            const resourceType = await this.resourceTypesService.findOne({ resourceName: 'food' });
            //update target resource
            await this.resourceService.updateRates(userConfigId, resourceType.id, 'add', extraRate);
            break;
        }
      }
    } else {
      //for tiles with resources
      for (const resource of resources) {
        const firstRate = resource.rate;
        const extraRate = Math.floor(benefits.factor * resource.rate);

        //if user get the tile with attack, so both of tile
        //resource and develop resource should be added to user
        //otherwise, only tile resource or develop user assigned
        const rate = mode === 'both' ? firstRate + extraRate : mode === 'develop' ? extraRate : firstRate;

        //update following resource
        await this.resourceService.updateRates(userConfigId, resource.typeId, 'add', rate);
      }
    }
  }

  /**
   * Revokes resources from a user for a specific map tile upgrade type.
   *
   * @param {MapConquerTypes} type - The type of map tile upgrade.
   * @param {MapExtraResourceData[]} resources - The resources to be revoked.
   */
  private async revokeResources(
    userConfigId: number,
    mode: 'tile' | 'develop' | 'both',
    type: MapConquerTypes,
    resources: MapExtraResourceData[],
    benefits: MapTileUpgradeBenefits
  ) {
    //for types of upgrades that the tile has no resources
    if (resources.length === 0) {
      if (mode !== 'tile') {
        const extraRate = benefits.min;
        switch (type) {
          case 'agriculture':
          case 'fishing':
            const resourceType = await this.resourceTypesService.findOne({ resourceName: 'food' });
            //update target resource
            await this.resourceService.updateRates(userConfigId, resourceType.id, 'sub', extraRate);
            break;
        }
      }
    } else {
      //for tiles with resources
      for (const resource of resources) {
        const firstRate = resource.rate;
        const extraRate = Math.floor(benefits.factor * resource.rate);

        //if user lose the tile from attack, so both of tile
        //and develop resources should be revoked from user
        //otherwise, only tile resource or develop user revoked
        const rate = mode === 'both' ? firstRate + extraRate : mode === 'develop' ? extraRate : firstRate;

        //update following resource
        await this.resourceService.updateRates(userConfigId, resource.typeId, 'sub', rate);
      }
    }
  }

  /**
   *
   */
  private manageTileProperties(
    tile: MapExtraData,
    action: 'add' | 'sub',
    type: 'defense',
    userConfigId: number,
    value: number
  ): MapExtraData {
    if (!tile.properties || tile.properties.length === 0) {
      //add property if system want to add value for that user
      //otherwise, do not create properties
      tile.properties =
        action === 'add'
          ? [
              {
                userConfigId,
                type,
                value,
              },
            ]
          : [];
    } else {
      const valueToAdd = action === 'add' ? value : -1 * value;

      const found = tile.properties.find((x) => x.userConfigId === userConfigId && x.type === type);
      if (found) {
        found.value = Math.max(found.value + valueToAdd, 0);
      } else {
        //if system want to add value for that user
        //otherwise, do not push properties
        if (valueToAdd > 0) {
          tile.properties.push({
            userConfigId,
            type,
            value: valueToAdd,
          });
        }
      }
    }
    return tile;
  }
}
