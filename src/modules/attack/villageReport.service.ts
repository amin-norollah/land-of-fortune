import { Injectable } from '@nestjs/common';
import { GeneralService } from 'src/shared/services/general.service';
import { PeopleService } from '../people/people.service';
import { PeopleTypesService } from '../people/peopleTypes.service';
import { CoinService } from '../resource/coin.service';
import { ResourceService } from '../resource/resource.service';
import { UsersScoreService } from '../users/userScores.service';
import { VillageService } from '../village/village.service';
import { BattleReportService } from './battleReport.service';
import { PeopleTypes, Coin } from '@prisma/client';
import { VillageWithPeople } from '../village/dtos/village.dto';
import { AttackWithPeople } from './models/attack.dto';
import { BattleReportDetails, BattleScores, DeadPerson, CapturedPerson, LootItem } from './models/battleReport';
import { ResourceWithConsumption } from '../resource/dtos/resource.dto';

@Injectable()
export class VillageReportService {
  constructor(
    private readonly generalService: GeneralService,
    private readonly battleReportService: BattleReportService,
    private readonly userScoreService: UsersScoreService,
    private readonly villageService: VillageService,
    private readonly coinService: CoinService,
    private readonly resourceService: ResourceService,
    private readonly peopleService: PeopleService,
    private readonly peopleTypesService: PeopleTypesService
  ) {}

  /**
   * (if attacker requests)
   * Calculates the attack process, updates scores, and applies punishment on the defender. Also generates a report as a JSON string.
   *
   * @async
   * @param {VillageAttackWithPeople} vilAttack - The details of the attack, including the source and destination villages.
   * @returns {Promise<string>} - An object containing the result of the attack (win or lose) and the battle report as a JSON string.
   */
  async reportFromAttacker(vilAttack: AttackWithPeople): Promise<BattleReportDetails | null> {
    //get all the people types
    const peopleTypes = await this.peopleTypesService.findAll();

    //find the defender's user and village
    const desVillage = await this.villageService.findWithoutCacheWithPeople(vilAttack.destVillageId!);
    if (!desVillage) {
      return null;
    }

    //find the defender's resources
    const desCoin = await this.coinService.findOneOrCreate(vilAttack.desUserConfigId);
    const desResources = await this.resourceService.findAll(vilAttack.desUserConfigId);
    if (!desCoin) {
      return null;
    }

    //calculate the battle report
    const report: BattleReportDetails = this.calculateAttack(
      vilAttack,
      desVillage,
      desResources.data,
      peopleTypes,
      desCoin
    );

    //update the scores for both the attacker and defender
    await this.userScoreService.updateScores(vilAttack.srcUserConfigId, { attack: report.scores.attack });
    await this.userScoreService.updateScores(vilAttack.desUserConfigId, { defense: report.scores.defense });

    //reduce the defender's options
    await this.claimDefender(vilAttack.desUserConfigId, report, desVillage);

    return report;
  }

  /**
   * (if defender requests)
   * Calculates the attack process, updates scores, and applies punishment on the defender. Also generates a report as a JSON string.
   *
   * @async
   * @param {AttackWithPeople} vilAttack - The details of the attack, including the source and destination villages.
   * @returns {Promise<string>} - An object containing the result of the attack (win or lose) and the battle report as a JSON string.
   */
  async reportFromDefender(vilAttack: AttackWithPeople): Promise<BattleReportDetails | null> {
    //get all the people types
    const peopleTypes = await this.peopleTypesService.findAll();

    //find the defender's village
    const desVillage = await this.villageService.findWithoutCacheWithPeople(vilAttack.destVillageId!);
    if (!desVillage) {
      return null;
    }

    //find the defender's resources
    const desCoin = await this.coinService.findOneOrCreate(vilAttack.srcUserConfigId);
    const desResources = await this.resourceService.findAll(vilAttack.srcUserConfigId);
    if (!desCoin) {
      return null;
    }

    //calculate the battle report
    const report: BattleReportDetails = this.calculateAttack(
      vilAttack,
      desVillage,
      desResources.data,
      peopleTypes,
      desCoin
    );

    //update the scores for both the attacker and defender
    await this.userScoreService.updateScores(vilAttack.srcUserConfigId, { attack: report.scores.attack });
    await this.userScoreService.updateScores(vilAttack.desUserConfigId, { defense: report.scores.defense });

    //reduce the defender's options
    await this.claimDefender(vilAttack.desUserConfigId, report, desVillage);

    return report;
  }

  /**
   *
   * @param user
   * @param vilId
   * @param report
   * @param vilAttack
   */
  async claimDefender(usersConfigId: number, report: BattleReportDetails, village: VillageWithPeople) {
    //reduce the defender's coins
    if (report.attacker.coins > 0) {
      await this.coinService.updateAmount(usersConfigId, 'sub', report.attacker.coins);
    }

    //reduce the defender's resources
    if (report.attacker.loots.length > 0) {
      await this.resourceService.updateLoots(usersConfigId, 'sub', report.attacker.loots);
    }

    //guard
    if (!report.defender) {
      return;
    }

    //reduce the defender's captives
    if (report.attacker.captives.length > 0 || report.defender.captives.length > 0) {
      const _result = await this.peopleService.updateCaptives(village.id, {
        add: report.defender.captives,
        sub: report.attacker.captives,
      });
      if (!_result) {
        //TODO: handle it
        return;
      }
    }

    //reduce the defender's dead
    const peopleDeads: { release: number; dead: number; captives: number; peopleId: number }[] = village.people.map(
      (p) => {
        const dead = report.defender!.dead.find((x) => x.peopleTypeId === p.peopleTypesId)?.num || 0;
        const captives = report.defender!.captives.find((x) => x.peopleTypeId === p.peopleTypesId)?.num || 0;
        return {
          release: 0,
          dead: dead,
          captives: captives,
          peopleId: p.id,
        };
      }
    );
    await this.peopleService.releasePeople(village.id, peopleDeads);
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

    //guard
    if (!report.defender) {
      return;
    }

    //release the available blocked people, captives and apply dead
    const peopleBlocks: { release: number; dead: number; captives: number; peopleId: number }[] = peopleInvolved.map(
      (p) => {
        const involved = report.peopleInvolved.find((x) => x.peopleId === p.id);
        const dead = report.attacker.dead.find((x) => x.peopleTypeId === p.peopleTypesId)?.num || 0;
        const captives = report.attacker.captives.find((x) => x.peopleTypeId === p.peopleTypesId)?.num || 0;
        return {
          release: involved!.num,
          dead: dead,
          captives: captives,
          peopleId: p.id,
        };
      }
    );
    await this.peopleService.releasePeople(report.srcVillageId, peopleBlocks);

    //add the captives to the winner
    if (report.attacker.captives.length > 0) {
      const _result = await this.peopleService.updateCaptives(report.srcVillageId, {
        add: report.attacker.captives,
        sub: report.defender.captives,
      });
      if (!_result) {
        //TODO: handle it
        return;
      }
    }

    //add the coins to the winner
    if (report.attacker.coins > 0) {
      await this.coinService.updateAmount(usersConfigId, 'add', report.attacker.coins);
    }

    //add the resource to the winner
    if (report.attacker.loots.length > 0) {
      await this.resourceService.updateLoots(usersConfigId, 'add', report.attacker.loots);
    }
  }

  /**
   *NOTE: main calculate method
   */
  private calculateAttack(
    attack: AttackWithPeople,
    desVil: VillageWithPeople,
    desRes: ResourceWithConsumption[],
    peopleTypes: PeopleTypes[],
    coin: Coin
  ): BattleReportDetails {
    //check capabilities
    const allDefenseStrength =
      desVil.defense +
      desVil.people.reduce((total, people) => {
        const type = peopleTypes.find((x) => x.id === people.peopleTypesId);
        return total + (type!.defense * people.amount - people.block);
      }, 0);

    const allAttackStrength = attack.attackPeople!.reduce((total, vilAttack) => {
      const type = peopleTypes.find((x) => x.id === vilAttack.people.peopleTypesId);
      return total + type!.attack * vilAttack.num;
    }, 0);

    //score
    let result = this.generalService.mapToRange(allAttackStrength - allDefenseStrength, 0, 1, -150, 150);
    const attackScore = 2 * result - 1;
    const defenseScore = -1 * attackScore;
    const scores: BattleScores = {
      attack: attackScore,
      defense: defenseScore,
    };

    //captives
    const captivesDefender: CapturedPerson[] = this.battleReportService.calcCaptivesDefender(
      result,
      attack.attackPeople!,
      desVil.traps
    );
    const captivesAttacker: CapturedPerson[] = this.battleReportService.calcCaptivesAttacker(
      result,
      desVil.people,
      peopleTypes
    );

    //dead
    const deadAttacker: DeadPerson[] = this.battleReportService.calcDeadAttacker(
      result,
      attack.attackPeople!,
      captivesDefender
    );
    const deadDefender: DeadPerson[] = this.battleReportService.calcDeadDefender(
      result,
      desVil.people,
      captivesAttacker
    );

    //NOTE: Exception scenario
    const _totalAttackPeople = attack.attackPeople!.reduce((acc, person) => acc + person.num, 0);
    const _totalDeadAttacker = deadAttacker.reduce((acc, person) => acc + person.num, 0);
    const _totalCaptivesDefender = captivesDefender.reduce((acc, person) => acc + person.num, 0);
    //if attacker has no other warriors, so they must be defeated
    if (_totalAttackPeople <= _totalDeadAttacker + _totalCaptivesDefender) {
      result = 0;
      scores.attack = -1;
      scores.defense = 1;
    }

    //loots
    const lootsAttacker: LootItem[] = this.battleReportService.calcLoots(result, desRes);

    //coins
    const coinAttacker: number = this.battleReportService.calcCoins(result, coin);

    return {
      type: attack.type,
      srcVillageId: attack.srcVillageId,
      desVillageId: attack.destVillageId,
      srcAddress: attack.srcAddress,
      desAddress: attack.desAddress,
      peopleInvolved: attack.attackPeople!.map((x) => {
        return {
          num: x.num,
          peopleId: x.peopleId,
          peopleTypeId: x.people.peopleTypesId,
        };
      }),

      result: result > 0.5 ? 'raided' : 'failed',
      scores,
      attacker: {
        coins: coinAttacker,
        loots: lootsAttacker,
        captives: captivesAttacker,
        dead: deadAttacker,
      },
      defender: {
        captives: captivesDefender,
        dead: deadDefender,
      },
    };
  }
}
