import { Injectable } from '@nestjs/common';
import { BattleReport, BattleScores, CapturedPerson, DeadPerson, LootItem } from './dtos/battleReport';
import { ScoreType } from 'src/shared/types/score.type';
import { UsersScoreService } from '../users/userScores.service';
import { IUserPayload } from 'src/shared/decorators/user-payload.decorator';
import { VillageAttackWithPeople, VillagePeopleAttackWithPeople } from './dtos/villageAttack.dto';
import { ResourceService } from '../resource/resource.service';
import { UsersService } from '../users/user.service';
import { Coin, People, Resource } from '@prisma/client';
import { VillageWithPeople } from './dtos/village.dto';
import { PeopleTypesService } from '../people/peopleTypes.service';
import { PeopleTypes } from '../people/dtos/peopleTypes';
import { PeopleService } from '../people/people.service';
import { VillageService } from './village.service';
import { GeneralService } from 'src/shared/services/general.service';
import { CoinService } from '../resource/coin.service';

@Injectable()
export class BattleReportService {
  constructor(
    private readonly generalService: GeneralService,
    private readonly userService: UsersService,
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
   * @param {IUserPayload} user - The user initiating the attack.
   * @param {VillageAttackWithPeople} vilAttack - The details of the attack, including the source and destination villages.
   * @returns {Promise<{ result: ScoreType, report: string }>} - An object containing the result of the attack (win or lose) and the battle report as a JSON string.
   */
  async reportFromAttacker(
    user: IUserPayload,
    vilAttack: VillageAttackWithPeople
  ): Promise<{
    result: ScoreType;
    report: string;
  }> {
    //get all the people types
    const peopleTypes = await this.peopleTypesService.findAll();

    //find the defender's user and village
    const desVillage: VillageWithPeople = await this.villageService.findWithoutCacheWithPeople(vilAttack.destVillageId);
    const desUser = await this.getUser(desVillage.usersId);

    //find the defender's resources
    const desCoin = await this.coinService.findOneOrCreate(desUser);
    const desResources = await this.resourceService.findAll(desUser);

    //calculate the battle report
    const report: BattleReport = this.calculateAttack(vilAttack, desVillage, desResources.data, peopleTypes, desCoin);

    //update the scores for both the attacker and defender
    await this.userScoreService.updateScores(user, { attack: report.scores.attack });
    await this.userScoreService.updateScores(desUser, { attack: report.scores.defense });

    //reduce the defender's options
    await this.claimDefender(desUser, report, desVillage);

    //determine the result of the attack
    const result: ScoreType = report.scores.attack > 0 ? 'win' : 'lose';
    return { result: result, report: JSON.stringify(report) };
  }

  /**
   * (if defender requests)
   * Calculates the attack process, updates scores, and applies punishment on the defender. Also generates a report as a JSON string.
   *
   * @async
   * @param {IUserPayload} user - The user initiating the attack.
   * @param {VillageAttackWithPeople} vilAttack - The details of the attack, including the source and destination villages.
   * @returns {Promise<{ result: ScoreType, report: string }>} - An object containing the result of the attack (win or lose) and the battle report as a JSON string.
   */
  async reportFromDefender(
    user: IUserPayload,
    vilAttack: VillageAttackWithPeople
  ): Promise<{
    result: ScoreType;
    report: string;
  }> {
    //get all the people types
    const peopleTypes = await this.peopleTypesService.findAll();

    //find the attacker's user and village
    const srcVillage = await this.villageService.findWithoutCache(vilAttack.srcVillageId);
    const srcUser = await this.getUser(srcVillage.usersId);

    //find the defender's village
    const desVillage: VillageWithPeople = await this.villageService.findWithoutCacheWithPeople(vilAttack.destVillageId);

    //find the defender's resources
    const desCoin = await this.coinService.findOneOrCreate(user);
    const desResources = await this.resourceService.findAll(user);

    //calculate the battle report
    const report: BattleReport = this.calculateAttack(vilAttack, desVillage, desResources.data, peopleTypes, desCoin);

    //update the scores for both the attacker and defender
    await this.userScoreService.updateScores(srcUser, { attack: report.scores.attack });
    await this.userScoreService.updateScores(user, { attack: report.scores.defense });

    //reduce the defender's options
    await this.claimDefender(user, report, desVillage);

    //determine the result of the attack
    const result: ScoreType = report.scores.attack > 0 ? 'win' : 'lose';

    return { result: result, report: JSON.stringify(report) };
  }

  /**
   *
   * @param user
   * @param vilId
   * @param report
   * @param vilAttack
   */
  async claimDefender(user: IUserPayload, report: BattleReport, village: VillageWithPeople) {
    //reduce the defender's coins
    if (report.attacker.coins > 0) {
      await this.coinService.updateAmount(user, 'sub', report.attacker.coins);
    }

    //reduce the defender's resources
    if (report.attacker.loots.length > 0) {
      await this.resourceService.updateLoots(user, 'sub', report.attacker.loots);
    }

    //reduce the defender's captives
    if (report.attacker.captives.length > 0 || report.defender.captives.length > 0) {
      await this.peopleService.updateCaptives(village.id, {
        add: report.defender.captives,
        sub: report.attacker.captives,
      });
    }

    //reduce the defender's dead
    const peopleDeads: { release: number; dead: number; peopleId: number }[] = village.people.map((p) => {
      const dead = report.defender.dead.find((x) => x.peopleTypeId === p.peopleTypesId)?.num || 0;
      return {
        release: 0,
        dead: dead,
        peopleId: p.id,
      };
    });
    await this.peopleService.releasePeople(village.id, peopleDeads);
  }

  /**
   * Handles the process of an attacker claiming the reward from a village attack.
   *
   * @param {IUserPayload} user - The user claiming the reward.
   * @param {number} vilId - The ID of the village where the attack took place.
   * @param {VillageAttackWithPeople} vilAttack - The details of the village attack.
   */
  async claimAttacker(user: IUserPayload, vilId: number, vilAttack: VillageAttackWithPeople) {
    //get the battle report from the attack
    const report: BattleReport = JSON.parse(vilAttack.report);

    //release the available blocked people and apply dead
    const peopleBlocks: { release: number; dead: number; peopleId: number }[] = vilAttack.villagePeopleAttack.map(
      (p) => {
        const dead = report.attacker.dead.find((x) => x.peopleTypeId === p.people.peopleTypesId)?.num || 0;
        return {
          release: p.num,
          dead: dead,
          peopleId: p.peopleId,
        };
      }
    );
    await this.peopleService.releasePeople(vilId, peopleBlocks);

    //add the captives to the winner
    if (report.attacker.captives.length > 0) {
      await this.peopleService.updateCaptives(vilId, {
        add: report.attacker.captives,
        sub: report.defender.captives,
      });
    }

    //add the coins to the winner
    if (report.attacker.coins > 0) {
      await this.coinService.updateAmount(user, 'add', report.attacker.coins);
    }

    //add the resource to the winner
    if (report.attacker.loots.length > 0) {
      await this.resourceService.updateLoots(user, 'add', report.attacker.loots);
    }
  }

  /**
   *
   */
  async getUser(userId: string) {
    const tmp = await this.userService.findById(userId);
    return { id: userId, username: tmp.username } as IUserPayload;
  }

  /**
   *NOTE: main calculate method
   */
  private calculateAttack(
    vilAttack: VillageAttackWithPeople,
    desVil: VillageWithPeople,
    desRes: Resource[],
    peopleTypes: PeopleTypes[],
    coin: Coin
  ): BattleReport {
    //check capabilities
    const allDefenseStrength =
      desVil.defense +
      desVil.people.reduce((total, people) => {
        const type = peopleTypes.find((x) => x.id === people.peopleTypesId);
        return total + (type.defense * people.amount - people.block);
      }, 0);

    const allAttackStrength = vilAttack.villagePeopleAttack.reduce((total, vilAttack) => {
      const type = peopleTypes.find((x) => x.id === vilAttack.people.peopleTypesId);
      return total + type.attack * vilAttack.num;
    }, 0);

    //score
    const result = this.generalService.mapToRange(allAttackStrength - allDefenseStrength, -1, 1, -150, 150);
    const scores: BattleScores = { attack: result, defense: -1 * result };

    //Attacker section
    //dead
    const deadAttacker: DeadPerson[] = this.calcDeadAttacker(result, vilAttack.villagePeopleAttack);

    //captives
    const captivesAttacker: CapturedPerson[] = this.calcCaptivesAttacker(result, desVil.people, peopleTypes);

    //loots
    const lootsAttacker: LootItem[] = this.calcLoots(result, desRes);

    //coins
    const coinAttacker: number = this.calcCoins(result, coin);

    //Defender Section
    //dead
    const deadDefender: DeadPerson[] = this.calcDeadDefender(result, desVil.people);

    //captives
    const captivesDefender: CapturedPerson[] = this.calcCaptivesDefender(result, desVil.people, desVil.traps);

    return {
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

  /**
   *
   */
  private calcDeadAttacker(result: number, people: VillagePeopleAttackWithPeople[]): DeadPerson[] {
    const margin = 0.3;
    const percent = result > margin ? 0 : -1 * (result - margin) * 0.25;

    if (percent > 0)
      return people
        .map((person) => {
          return {
            num: Math.floor(person.num * percent),
            peopleTypeId: person.people.peopleTypesId,
          };
        })
        .filter((x) => x.num > 0);
    else return [];
  }

  /**
   *
   */
  private calcCaptivesAttacker(result: number, people: People[], peopleTypes: PeopleTypes[]): CapturedPerson[] {
    const margin = 0.3;
    const percent = result > -margin ? (result + margin) * 0.25 : 0;

    const peopleType = peopleTypes;

    const allPeople = people.reduce((total, people) => {
      return total + people.amount;
    }, 0);
    if (percent > 0)
      return people
        .map((person) => {
          const valid = peopleType.find((x) => x.id === person.peopleTypesId)?.type;
          if (allPeople >= 65 && valid)
            return {
              num: Math.floor(person.amount * percent),
              peopleTypeId: person.peopleTypesId,
            };
          else return { num: 0, peopleTypeId: 0 };
        })
        .filter((x) => x.num > 0);
    else return [];
  }

  /**
   *
   */
  private calcLoots(result: number, resource: Resource[]): LootItem[] {
    const percent = Math.max(0, 0.5 * result);

    if (percent > 0)
      return resource
        .map((res) => {
          const amount = res.rate < res.amount ? res.rate : 0;
          const rnd = Math.random() / 10; //10 percent random data

          return {
            amount: Math.floor(amount * (percent + rnd)),
            resourceTypesId: res.resourceTypesId,
          };
        })
        .filter((x) => x.amount > 0);
    else return [];
  }

  /**
   *
   */
  private calcCoins(result: number, coin: Coin): number {
    const percent = Math.max(0, 0.2 * result);

    if (percent > 0) {
      const amount = coin.rate < coin.amount ? coin.rate : 0;
      const rnd = Math.random() / 5; //20 percent random data

      return Math.floor(amount * (percent + rnd) * 10) / 10;
    } else return 0;
  }

  /**
   *
   */
  private calcDeadDefender(result: number, people: People[]): DeadPerson[] {
    const margin = -0.5;
    const percent = result < margin ? 0 : (result - margin) * 0.25;

    if (percent > 0)
      return people
        .map((person) => {
          return {
            num: Math.floor((person.amount - person.block) * percent),
            peopleTypeId: person.peopleTypesId,
          };
        })
        .filter((x) => x.num > 0);
    else return [];
  }

  /**
   *
   */
  private calcCaptivesDefender(result: number, people: People[], traps: number): CapturedPerson[] {
    const percent = result < 0 ? result * 0.5 : 0;

    if (percent > 0 && traps > 0)
      return people
        .map((person) => {
          return {
            num: Math.min(person.amount, traps * percent),
            peopleTypeId: person.peopleTypesId,
          };
        })
        .filter((x) => x.num > 0);
    else return [];
  }
}
