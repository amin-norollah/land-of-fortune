import { Injectable } from '@nestjs/common';

import { ConfigService } from '@nestjs/config';
import { PrismaService } from 'src/shared/services/prisma.service';
import { BattleNewsProtobufService } from 'src/shared/services/protobuf/battleNewsProtobuf.service';
import { BattleNews } from '@prisma/client';
import { BattleNewsDetails } from './models/battleNews';
import { CustomCacheManagerService } from '../cache/cachManager.service';
import { MapCoordinate } from '../map/models/map.model';

@Injectable()
export class BattleNewsService {
  readonly cacheTTL: number;

  constructor(
    private prisma: PrismaService,
    private readonly cacheManager: CustomCacheManagerService,
    private readonly configService: ConfigService,
    private readonly protobufService: BattleNewsProtobufService
  ) {
    this.cacheTTL = +(this.configService.get<string>('BATTLE_NEWS_CACHE_TTL') ?? 30000);
  }

  /**
   *
   */
  async find(mapId: number, coordinate: string): Promise<BattleNews[]> {
    const output: BattleNews[] = [];
    let coordinates = this.generateCoordinates(new MapCoordinate(coordinate));

    //get news from cache if exist
    const cacheResults = (
      await Promise.all(
        coordinates.map(async (co) => {
          const newsKey = `news${mapId}-${co.convertToString()}`;
          const news = await this.cacheManager.get<BattleNews[]>(newsKey, true);
          if (news) {
            output.push(...news);
            return co.convertToString();
          }
          return null;
        })
      )
    ).filter((co) => co !== null);

    //filter out cached coordinates
    coordinates = coordinates.filter((item) => {
      const target = item.convertToString();
      return !cacheResults.includes(target);
    });

    //get other coordinates from db and cache them
    //fetch news in a single request
    if (coordinates.length > 0) {
      const dbResults = await this.prisma.battleNews.findMany({
        where: {
          mapId: mapId,
          OR: coordinates.map((co) => ({
            coordinateX: co.x,
            coordinateY: co.y,
          })),
        },
      });

      //grouping news by coordinate
      const groupedNews = dbResults.reduce(
        (acc, news) => {
          const key = `${news.coordinateX},${news.coordinateY}`;
          if (!acc[key]) {
            acc[key] = []; //initialize array
          }
          acc[key].push(news);
          return acc;
        },
        {} as Record<string, BattleNews[]>
      );

      //caching grouped news
      for (const co of coordinates) {
        const key = `${co.x},${co.y}`;
        const newsKey = `news${mapId}-${key}`;
        const newsArray = groupedNews[key] || [];
        await this.cacheManager.set(newsKey, newsArray, this.cacheTTL);
        output.push(...newsArray);
      }
    }

    return output;
  }

  /**
   *
   */
  async create(
    createDto: {
      mapId: number;
      coordinateX: number;
      coordinateY: number;
      tileId: number;
    },
    report: BattleNewsDetails
  ): Promise<void> {
    const _report = this.protobufService.serializeData(report);
    await this.prisma.battleNews.create({
      data: { ...createDto, report: Buffer.from(_report) },
    });

    //remove from cache if exist
    await this.cacheManager.del(`news${createDto.mapId}-${createDto.coordinateX},${createDto.coordinateY}`);
  }

  /**
   * TODO: use it in the scheduled task
   */
  async removeMany(date: Date) {
    await this.prisma.battleNews.deleteMany({
      where: {
        createAt: {
          lt: date, //removes all records with createAt less than the specified date
        },
      },
    });
  }

  /**
   * Generates an array of MapCoordinate instances based on the given x and y coordinates.
   * The coordinates generated will include
   * (x-1, y-1),
   * (x-1, y),
   * (x-1, y+1),
   * (x, y-1),
   * (x, y),
   * (x, y+1),
   * (x+1, y-1),
   * (x+1, y),
   * and (x+1, y+1).
   */
  private generateCoordinates(coordinate: MapCoordinate): MapCoordinate[] {
    const coordinates: MapCoordinate[] = [];

    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        coordinates.push(new MapCoordinate(coordinate.x + dx, coordinate.y + dy));
      }
    }

    return coordinates;
  }
}
