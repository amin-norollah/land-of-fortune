import { Injectable } from '@nestjs/common';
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
import { BattleNewsDetails, BattleNewsType } from './models/battleNews';
import { BattleNewsService } from './battleNews.service';

@Injectable()
export class TileReportService {
  constructor(
    private readonly battleReportService: BattleReportService,
    private readonly usersConfigService: UsersConfigService,
    private readonly userScoreService: UsersScoreService,
    private readonly coinService: CoinService,
    private readonly peopleService: PeopleService,
    private readonly peopleTypesService: PeopleTypesService,
    private readonly mapBlocksService: MapBlocksService,
    private readonly mapTileAssigneeService: MapTileAssigneeService,
    private readonly mapTileBenefitsService: MapTileUpgradeBenefitsService,
    private readonly mapNeighborsService: MapNeighborsService,
    private readonly newsService: BattleNewsService
  ) {}

  /**
   *
   */
  async report(attack: AttackWithPeople): Promise<BattleReportDetails | null> {
    //get all the people types
    const peopleTypes = await this.peopleTypesService.findAll();

    // create address
    const address: IMapAddress = attack.desAddress;

    //find tile data
    const rowTiles = await this.mapNeighborsService.findNeighborsBlocks(address);
    const tiles = this.mapNeighborsService.extractTiles(rowTiles, address.tileId);

    //calculate the battle report
    const report: BattleReportDetails = this.calculateAttack(attack, attack.type, tiles.targetTile, peopleTypes);

    //update the scores for both the attacker and defender
    await this.userScoreService.updateScores(attack.srcUserConfigId, { attack: report.scores.attack });
    await this.userScoreService.updateScores(attack.desUserConfigId, { defense: report.scores.defense });

    if (!tiles.targetTile.extra || !tiles.targetTile.extra.conquer) {
      return null;
    }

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
          tiles.targetTile.extra.resource || []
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
          tiles.targetTile.extra.resource || []
        );
        await this.mapTileAssigneeService.assign(
          attack.srcUserConfigId,
          mapBenefits,
          tileMode,
          address,
          conquerType,
          tiles.targetTile.extra.resource || []
        );
        const userConfig = await this.usersConfigService.findOne({ userConfigId: attack.srcUserConfigId });
        tiles.targetTile.extra.conquer.userConfigId = userConfig!.id;
        tiles.targetTile.extra.conquer.color = userConfig!.color;

        //create news report
        const desUserConfig = await this.usersConfigService.findOne({ userConfigId: attack.desUserConfigId });
        if (desUserConfig) {
          const news: BattleNewsDetails = {
            profile: {
              prefix: desUserConfig.prefix,
              image: desUserConfig.image,
              name: desUserConfig.name,
            },
            messageType: BattleNewsType.ca,
            messageData: Math.floor(report.scores.defense * 100),
          };
          await this.newsService.create(
            {
              mapId: attack.desAddress.mapId,
              coordinateX: +attack.desAddress.blockCo.split(',')[0],
              coordinateY: +attack.desAddress.blockCo.split(',')[1],
              tileId: address.tileId,
            },
            news
          );
        }
      }

      //tile updated
      await this.mapBlocksService.updateBlockTiles(address.mapId, address.blockCo, rowTiles.targetBlock.tiles);

      //claim battle results
      await this.claimAttacker(attack.srcUserConfigId, report);

      //level progress in src user
      await this.usersConfigService.levelProgress({ userConfigId: attack.srcUserConfigId }, 10);
    }

    return report;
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
    const peopleBlocks: { release: number; dead: number; captives: number; peopleId: number }[] = peopleInvolved.map(
      (p) => {
        const involved = report.peopleInvolved.find((x) => x.peopleId === p.id);
        const dead = report.attacker.dead.find((x) => x.peopleTypeId === p.peopleTypesId)?.num || 0;
        return {
          release: involved!.num,
          dead: dead,
          captives: 0,
          peopleId: p.id,
        };
      }
    );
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
    attack: AttackWithPeople,
    type: AttackType,
    targetTile: MapTiles,
    peopleTypes: PeopleTypes[]
  ): BattleReportDetails {
    //check capabilities
    const allDefenseStrength =
      targetTile.extra?.properties?.find((x) => x.type === 'defense' && x.userConfigId === attack.desUserConfigId)
        ?.value || 0;

    const allAttackStrength = attack.attackPeople!.reduce((total, vilAttack) => {
      const type = peopleTypes.find((x) => x.id === vilAttack.people.peopleTypesId);
      return total + type!.attack * vilAttack.num;
    }, 0);

    //score
    const scores: BattleScores = {
      attack: allAttackStrength / (allAttackStrength + allDefenseStrength),
      defense: allDefenseStrength / (allAttackStrength + allDefenseStrength),
    };

    //Attacker dead
    const deadAttacker: DeadPerson[] = this.battleReportService.calcDeadAttacker(scores, attack.attackPeople!, []);

    //NOTE: Exception scenario
    const _totalAttackPeople = attack.attackPeople!.reduce((acc, person) => acc + person.num, 0);
    const _totalDeadAttacker = deadAttacker.reduce((acc, person) => acc + person.num, 0);
    //if attacker has no other warriors, so they must be defeated
    if (_totalAttackPeople <= _totalDeadAttacker) {
      scores.attack = 0;
      scores.defense = 1;
    }

    return {
      type: attack.type,
      srcVillageId: attack.srcVillageId,
      desVillageId: attack.destVillageId,
      srcAddress: attack.srcAddress,
      desAddress: attack.desAddress,
      peopleInvolved: attack.attackPeople!.map((x) => ({
        num: x.num,
        peopleId: x.peopleId,
        peopleTypeId: x.people.peopleTypesId,
      })),

      result: scores.attack > 0.85 ? (type === 'capture' ? 'captured' : 'destroyed') : 'failed',
      scores,
      attacker: {
        coins: scores.attack > 0.85 ? 300 + 2 * allDefenseStrength : 0,
        loots: [],
        captives: [],
        dead: deadAttacker,
      },
    };
  }
}
