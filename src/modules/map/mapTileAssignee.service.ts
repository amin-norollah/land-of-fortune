import { Injectable } from '@nestjs/common';
import { IUserPayload } from 'src/shared/decorators/user-payload.decorator';
import { MapTileUpgradeTypes } from 'src/shared/types/mapTypes.type';
import { MapExtraResourceData } from './models/mapTileData.model';
import { ResourceService } from '../resource/resource.service';
import { ResourceTypesService } from '../resource/resourceTypes.service';
import { MapTileUpgradeBenefits } from './models/mapTileUpgradeTypes.model';
@Injectable()
export class MapTileAssigneeService {
  constructor(
    private readonly resourceService: ResourceService,
    private readonly resourceTypesService: ResourceTypesService
  ) {}

  /**
   * Assigns resources to a user for a specific map tile upgrade type.
   *
   * @param {IUserPayload} user - The user to whom the resources will be assigned.
   * @param {MapTileUpgradeTypes} type - The type of map tile upgrade.
   * @param {MapExtraResourceData[]} resources - The resources to be assigned.
   */
  async assignResources(
    user: IUserPayload,
    mode: 'tile' | 'develop' | 'both',
    type: MapTileUpgradeTypes,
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
            await this.resourceService.updateRates(user, resourceType.id, 'add', extraRate);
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
        await this.resourceService.updateRates(user, resource.typeId, 'add', rate);
      }
    }
  }

  /**
   * Revokes resources from a user for a specific map tile upgrade type.
   *
   * @param {IUserPayload} user - The user from whom the resources will be revoked.
   * @param {MapTileUpgradeTypes} type - The type of map tile upgrade.
   * @param {MapExtraResourceData[]} resources - The resources to be revoked.
   */
  async revokeResources(
    user: IUserPayload,
    mode: 'tile' | 'develop' | 'both',
    type: MapTileUpgradeTypes,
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
            await this.resourceService.updateRates(user, resourceType.id, 'sub', extraRate);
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
        await this.resourceService.updateRates(user, resource.typeId, 'sub', rate);
      }
    }
  }
}
