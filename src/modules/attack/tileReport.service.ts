import { Injectable } from '@nestjs/common';
import { GeneralService } from 'src/shared/services/general.service';
import { PeopleService } from '../people/people.service';
import { PeopleTypesService } from '../people/peopleTypes.service';
import { CoinService } from '../resource/coin.service';
import { UsersScoreService } from '../users/userScores.service';
import { BattleReportService } from './battleReport.service';
import { PeopleTypes, AttackType } from '@prisma/client';
import { AttackWithPeople } from './models/attack.dto';
import { BattleReportDetails, BattleScores, DeadPerson } from './models/battleReport';
import { MapNeighborsService } from '../map/mapNeighbors.service';
import { MapBlocksService } from '../map/mapBlocks.service';
import { MapTiles } from '../map/models/mapTileData.model';
import { MapTileAssigneeService } from '../map/mapTileAssignee.service';
import { MapConquerTypes } from 'src/shared/types/mapTypes.type';
import { MapTileUpgradeBenefitsService } from '../map/mapTileUpgradeBenefits.service';
import { UsersConfigService } from '../users/userConfig.service';
import { IMapAddress } from '../map/models/mapAddress.model';

@Injectable()
export class TileReportService {
  constructor(
    private readonly generalService: GeneralService,
    private readonly battleReportService: BattleReportService,
    private readonly usersConfigService: UsersConfigService,
    private readonly userScoreService: UsersScoreService,
    private readonly coinService: CoinService,
    private readonly peopleService: PeopleService,
    private readonly peopleTypesService: PeopleTypesService,
    private readonly mapBlocksService: MapBlocksService,
    private readonly mapTileAssigneeService: MapTileAssigneeService,
    private readonly mapTileBenefitsService: MapTileUpgradeBenefitsService,
    private readonly mapNeighborsService: MapNeighborsService
  ) {}

  /**
   *
   */
  async report(attack: AttackWithPeople): Promise<string> {
    //get all the people types
    const peopleTypes = await this.peopleTypesService.findAll();

    // create address
    const address: IMapAddress = {
      mapId: attack.mapId,
      blockCo: attack.coordinate,
      tileId: attack.tileId,
    };

    //find tile data
    const rowTiles = await this.mapNeighborsService.findNeighborsBlocks(address);
    const tiles = this.mapNeighborsService.extractTiles(rowTiles, attack.tileId);

    //calculate the battle report
    const report: BattleReportDetails = this.calculateAttack(attack, attack.type, tiles.targetTile, peopleTypes);

    //update the scores for both the attacker and defender
    await this.userScoreService.updateScores(attack.srcUserConfigId, { attack: report.scores.attack });
    await this.userScoreService.updateScores(attack.desUserConfigId, { attack: report.scores.defense });

    //tile process
    if (report.result !== 'failed') {
      const conquerType = tiles.targetTile.extra.conquer.type as MapConquerTypes;
      const mapBenefits = await this.mapTileBenefitsService.findOne({
        benefitName: conquerType,
      });
      if (report.result === 'destroyed') {
        await this.mapTileAssigneeService.revoke(
          attack.desUserConfigId,
          mapBenefits,
          'develop',
          address,
          conquerType,
          tiles.targetTile.extra.resource
        );
        tiles.targetTile.extra.conquer.type = 'none' as MapConquerTypes;
      }
      if (report.result === 'captured') {
        const tileMode = conquerType === 'none' ? 'tile' : 'both';
        await this.mapTileAssigneeService.revoke(
          attack.desUserConfigId,
          mapBenefits,
          tileMode,
          address,
          conquerType,
          tiles.targetTile.extra.resource
        );
        await this.mapTileAssigneeService.assign(
          attack.srcUserConfigId,
          mapBenefits,
          tileMode,
          address,
          conquerType,
          tiles.targetTile.extra.resource
        );
        const userConfig = await this.usersConfigService.findByUserConfigId(attack.srcUserConfigId);
        tiles.targetTile.extra.conquer.userConfigId = userConfig.id;
        tiles.targetTile.extra.conquer.color = userConfig.color;
      }

      //TODO: check if tile updated successfully
      await this.mapBlocksService.updateBlockTiles(address.mapId, address.blockCo, rowTiles.targetBlock.tiles);
    }

    return JSON.stringify(report);
  }

  /**
   * Handles the process of an attacker claiming the reward from a village attack.
   *
   * @param {BattleReportDetails} report - The details of the village attack.
   */
  async claimAttacker(usersConfigId: number, report: BattleReportDetails) {
    //get related people
    const peopleInvolved = await this.peopleService.findAndFilter(
      report.srcVillageId,
      report.peopleInvolved.map((x) => x.peopleId)
    );

    //release the available blocked people and apply dead
    const peopleBlocks: { release: number; dead: number; peopleId: number }[] = peopleInvolved.map((p) => {
      const involved = report.peopleInvolved.find((x) => x.peopleId === p.id);
      const dead = report.attacker.dead.find((x) => x.peopleTypeId === p.peopleTypesId)?.num || 0;
      return {
        release: involved.num,
        dead: dead,
        peopleId: p.id,
      };
    });
    await this.peopleService.releasePeople(report.srcVillageId, peopleBlocks);

    //add the coins to the winner
    if (report.attacker.coins > 0) {
      await this.coinService.updateAmount(usersConfigId, 'add', report.attacker.coins);
    }
  }

  /**
   *NOTE: main calculate method
   */
  private calculateAttack(
    vilAttack: AttackWithPeople,
    type: AttackType,
    targetTile: MapTiles,
    peopleTypes: PeopleTypes[]
  ): BattleReportDetails {
    //check capabilities
    const allDefenseStrength =
      targetTile.extra?.properties?.find((x) => x.type === 'defense' && x.userConfigId === vilAttack.desUserConfigId)
        ?.value || 0;

    const allAttackStrength = vilAttack.villagePeopleAttack.reduce((total, vilAttack) => {
      const type = peopleTypes.find((x) => x.id === vilAttack.people.peopleTypesId);
      return total + type.attack * vilAttack.num;
    }, 0);

    //score
    const result = this.generalService.mapToRange(allAttackStrength - allDefenseStrength, -1, 1, -150, 150);
    const scores: BattleScores = { attack: result, defense: -1 * result };

    //Attacker dead
    const deadAttacker: DeadPerson[] = this.battleReportService.calcDeadAttacker(result, vilAttack.villagePeopleAttack);

    return {
      type: vilAttack.type,
      srcVillageId: vilAttack.srcVillageId,
      desVillageId: vilAttack.destVillageId,
      peopleInvolved: vilAttack.villagePeopleAttack.map((x) => {
        return {
          num: x.num,
          peopleId: x.peopleId,
        };
      }),

      result: result > 0.75 ? (type === 'capture' ? 'captured' : 'destroyed') : 'failed',
      scores,
      attacker: {
        coins: result > 0.75 ? 300 + 2 * allDefenseStrength : 0,
        loots: [],
        captives: [],
        dead: deadAttacker,
      },
    };
  }
}
