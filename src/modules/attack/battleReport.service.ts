import { Inject, Injectable } from '@nestjs/common';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import { ConfigService } from 'src/shared/services/config.service';
import { CapturedPerson, DeadPerson, LootItem } from './models/battleReport';
import { AttackPeopleWithPeople } from './models/attack.dto';
import { PrismaService } from 'src/shared/services/prisma.service';
import { BattleReports, Coin, People, PeopleTypes, Resource } from '@prisma/client';

@Injectable()
export class BattleReportService {
  cacheTTL: number = 30000;

  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private readonly configService: ConfigService
  ) {
    this.cacheTTL = +configService.get<string>('BATTLE_REPORT_CACHE_TTL');
  }

  /**
   *
   */
  async findOne(userConfigId: number, type: 'src' | 'des', reportId: number): Promise<BattleReports> {
    const reports = type === 'src' ? await this.findSrc(userConfigId) : await this.findDes(userConfigId);

    return reports.find((x) => x.id === reportId) || null;
  }

  /**
   *
   */
  async findSrc(userConfigId: number, limit: number = 15) {
    let reports = await this.cacheManager.get<BattleReports[]>(`ba-reports-src-${userConfigId}`);
    if (reports) return reports;

    //get user config and cache it
    reports = await this.prisma.battleReports.findMany({
      where: {
        srcUserConfigId: userConfigId,
      },
      take: limit,
    });
    await this.cacheManager.set(`ba-reports-src-${userConfigId}`, reports, this.cacheTTL);
    return reports;
  }

  /**
   *
   */
  async findDes(userConfigId: number, limit: number = 15) {
    let reports = await this.cacheManager.get<BattleReports[]>(`ba-reports-des-${userConfigId}`);
    if (reports) return reports;

    //get user config and cache it
    reports = await this.prisma.battleReports.findMany({
      where: {
        desUserConfigId: userConfigId,
      },
      take: limit,
    });
    await this.cacheManager.set(`ba-reports-des-${userConfigId}`, reports, this.cacheTTL);
    return reports;
  }

  /**
   *
   */
  async create(
    userConfigId: number,
    createDto: {
      report: string;
      mapId: number;
      coordinate: string;
      tileId: number;
      srcUserConfigId: number;
      desUserConfigId: number;
    }
  ): Promise<BattleReports> {
    const reports = await this.findSrc(userConfigId);

    //create new report
    const report = await this.prisma.battleReports.create({ data: { ...createDto, claim: false } });

    reports.push(report);
    await this.cacheManager.set(`ba-reports-src-${userConfigId}`, reports, this.cacheTTL);

    return report;
  }

  /**
   *
   */
  async updateClaim(userConfigId: number, reportId: number) {
    const reports = await this.findSrc(userConfigId);
    const found = reports.find((report) => report.id === reportId);

    //guard
    if (!found || found.claim || found.srcUserConfigId !== userConfigId) {
      return false;
    }

    //update db and cache
    await this.prisma.battleReports.update({
      where: { id: found.id },
      data: { claim: true },
    });
    found.claim = true;
    await this.cacheManager.set(`ba-reports-src-${userConfigId}`, reports, this.cacheTTL);
    return true;
  }

  /**
   *
   */
  calcDeadAttacker(result: number, people: AttackPeopleWithPeople[]): DeadPerson[] {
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
  calcCaptivesAttacker(result: number, people: People[], peopleTypes: PeopleTypes[]): CapturedPerson[] {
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
  calcLoots(result: number, resource: Resource[]): LootItem[] {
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
  calcCoins(result: number, coin: Coin): number {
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
  calcDeadDefender(result: number, people: People[]): DeadPerson[] {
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
  calcCaptivesDefender(result: number, people: People[], traps: number): CapturedPerson[] {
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
