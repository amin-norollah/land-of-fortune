import { Injectable } from '@nestjs/common';

import { ConfigService } from '@nestjs/config';
import { BattleReportDetails, CapturedPerson, DeadPerson, LootItem } from './models/battleReport';
import { AttackPeopleWithPeople } from './models/attack.dto';
import { PrismaService } from 'src/shared/services/prisma.service';
import { BattleReports, Coin, People, PeopleTypes } from '@prisma/client';
import { BattleReportsProtobufService } from 'src/shared/services/protobuf/battleReportsProtobuf.service';
import { CustomCacheManagerService } from '../cache/cachManager.service';
import { ResourceWithConsumption } from '../resource/dtos/resource.dto';

@Injectable()
export class BattleReportService {
  readonly cacheTTL: number;

  constructor(
    private prisma: PrismaService,
    private readonly cacheManager: CustomCacheManagerService,
    private readonly configService: ConfigService,
    private readonly protobufService: BattleReportsProtobufService
  ) {
    this.cacheTTL = +(configService.get<string>('BATTLE_REPORT_CACHE_TTL') ?? 30000);
  }

  /**
   *
   */
  async findOne(userConfigId: number, reportId: number): Promise<BattleReports | null> {
    const reports = await this.findAll(userConfigId);

    return reports.find((x) => x.id === reportId) || null;
  }

  /**
   *
   */
  async findAll(userConfigId: number, limit: number = 15) {
    let reports = await this.cacheManager.get<BattleReports[]>(`ba-reports-${userConfigId}`, true);
    if (reports) return reports;

    //get user config and cache it
    reports = await this.prisma.battleReports.findMany({
      where: {
        OR: [{ srcUserConfigId: userConfigId }, { desUserConfigId: userConfigId }],
      },
      take: limit,
    });
    await this.cacheManager.set(`ba-reports-${userConfigId}`, reports, this.cacheTTL);
    return reports;
  }

  /**
   *
   */
  async create(createDto: {
    report: BattleReportDetails;
    members: string;
    srcUserConfigId: number;
    desUserConfigId: number;
  }): Promise<BattleReports> {
    //create new report
    const serialized_report = Buffer.from(this.protobufService.serializeData(createDto.report));
    const report = await this.prisma.battleReports.create({
      data: { ...createDto, report: serialized_report, claim: false },
    });

    //add new report to cache for users has data in cache
    const srcReports = await this.cacheManager.get<BattleReports[]>(`ba-reports-${createDto.srcUserConfigId}`, true);
    if (srcReports) {
      srcReports.push(report);
      await this.cacheManager.set(`ba-reports-${createDto.srcUserConfigId}`, srcReports, this.cacheTTL);
    }

    const desReports = await this.cacheManager.get<BattleReports[]>(`ba-reports-${createDto.desUserConfigId}`, true);
    if (desReports) {
      desReports.push(report);
      await this.cacheManager.set(`ba-reports-${createDto.desUserConfigId}`, desReports, this.cacheTTL);
    }

    return report;
  }

  /**
   *
   */
  async updateClaim(userConfigId: number, reportId: number) {
    const reports = await this.findAll(userConfigId);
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
    await this.cacheManager.set(`ba-reports-${userConfigId}`, reports, this.cacheTTL);
    return true;
  }

  /**
   * result is between 0 and 1
   */
  calcDeadAttacker(result: number, people: AttackPeopleWithPeople[], defCaptives: CapturedPerson[]): DeadPerson[] {
    const margin = 0.8;
    const percent = result <= margin ? (1 - result) * 0.5 : 0;

    if (percent > 0)
      return people
        .map((person) => {
          const cap = defCaptives.find((x) => x.peopleTypeId === person.people.peopleTypesId)?.num || 0;
          return {
            num: Math.ceil(person.num * percent) - cap, //reduce people who captives in destination village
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
    const percent = result > margin ? result * 0.25 : 0;

    const peopleType = peopleTypes;

    const allWarriors = people.reduce((total, people) => {
      return total + people.amount;
    }, 0);
    if (percent > 0)
      return people
        .map((person) => {
          const valid = peopleType.find((x) => x.id === person.peopleTypesId)?.type;
          if (allWarriors > 30 && valid)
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
  calcLoots(result: number, resource: ResourceWithConsumption[]): LootItem[] {
    const margin = 0.5;
    const percent = result > margin ? (result - 0.5) * 0.5 : 0;

    if (percent > 0)
      return resource
        .map((res) => {
          const amount = res.rate < res.amount ? res.rate : res.rate / 2;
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
    const margin = 0.5;
    const percent = result > margin ? (result - 0.5) * 0.75 : 0;

    if (percent > 0) {
      const amount = coin.rate < coin.amount ? coin.rate : coin.rate / 2;
      const rnd = Math.random() / 5; //20 percent random data

      return Math.floor(amount * (percent + rnd) * 10) / 10;
    } else return 0;
  }

  /**
   *
   */
  calcDeadDefender(result: number, people: People[], defCaptives: CapturedPerson[]): DeadPerson[] {
    const margin = 0.5;
    const percent = result > margin ? (result - 0.5) * 0.5 : 0;

    if (percent > 0)
      return people
        .map((person) => {
          const cap = defCaptives.find((x) => x.peopleTypeId === person.peopleTypesId)?.num || 0;
          return {
            num: Math.floor((person.amount - person.block) * percent) - cap, //reduce people who captives in destination
            peopleTypeId: person.peopleTypesId,
          };
        })
        .filter((x) => x.num > 0);
    else return [];
  }

  /**
   *
   */
  calcCaptivesDefender(result: number, people: AttackPeopleWithPeople[], traps: number): CapturedPerson[] {
    const margin = 0.5;
    const percent = result < margin ? 1 - result : 0;

    let count = 0;
    if (percent > 0 && traps > 0)
      return people
        .sort((x, y) => y.people.peopleTypesId - x.people.peopleTypesId)
        .map((person) => {
          const prisoners = Math.max(Math.min(person.num, (traps - count) * percent), 0);
          count += prisoners;
          return {
            num: prisoners,
            peopleTypeId: person.people.peopleTypesId,
          };
        })
        .filter((x) => x.num > 0);
    else return [];
  }
}
