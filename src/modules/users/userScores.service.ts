import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from 'src/shared/services/prisma.service';
import { Score } from '@prisma/client';
import { CreateUserScoresDto, UpdateUserScoresDto } from './dtos/userScores.dto';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import { ConfigService } from 'src/shared/services/config.service';
import { GeneralService } from 'src/shared/services/general.service';

@Injectable()
export class UsersScoreService {
  cacheTTL: number = 30000;

  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private readonly generalService: GeneralService,
    private readonly configService: ConfigService
  ) {
    this.cacheTTL = +configService.get<string>('SCORE_CACHE_TTL');
  }

  /**
   *
   */
  async findByUsersConfigId(usersConfigId: number): Promise<Score | null> {
    //cache section
    const cache = await this.cacheManager.get(`score-${usersConfigId}`);
    if (cache) return cache as Score;

    const score = await this.prisma.score.findFirst({ where: { usersConfigId } });
    await this.cacheManager.set(`score-${usersConfigId}`, score, this.cacheTTL);
    return score;
  }

  /**
   *
   */
  async create(usersConfigId: number): Promise<Score> {
    const createDto: CreateUserScoresDto = {
      rank: 100000,
      attack: 0,
      defense: 0,
      usersConfigId: usersConfigId,
    };
    return this.prisma.score.create({ data: createDto });
  }

  /**
   *
   */
  async updateRank(usersConfigId: number, newRank: number): Promise<Score> {
    const currentScore = await this.findByUsersConfigId(usersConfigId);
    const updatedRank: UpdateUserScoresDto = { rank: newRank };

    //remove if it is stored in the cache
    await this.cacheManager.del(`score-${usersConfigId}`);

    return this.prisma.score.update({
      where: { id: currentScore.id, usersConfigId },
      data: updatedRank,
    });
  }

  /**
   * updates from battle report service
   */
  async updateScores(usersConfigId: number, newScore: { attack?: number; defense?: number }): Promise<Score> {
    const currentScore = await this.findByUsersConfigId(usersConfigId);
    const updatedScore: UpdateUserScoresDto = {
      attack: this.generalService.calculateNewAverage(currentScore.attack, 120, newScore.attack),
      defense: this.generalService.calculateNewAverage(currentScore.defense, 120, newScore.defense),
    };

    //remove if it is stored in the cache
    await this.cacheManager.del(`score-${usersConfigId}`);

    return this.prisma.score.update({
      where: { id: currentScore.id, usersConfigId },
      data: updatedScore,
    });
  }
}
