import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/shared/services/prisma.service';
import { Score } from '@prisma/client';
import { UpdateUserScoresDto } from './dtos/userScores.dto';

import { ConfigService } from '@nestjs/config';
import { GeneralService } from 'src/shared/services/general.service';
import { CustomCacheManagerService } from '../cache/cachManager.service';

@Injectable()
export class UsersScoreService {
  readonly cacheTTL: number = 30000;

  constructor(
    private prisma: PrismaService,
    private readonly cacheManager: CustomCacheManagerService,
    private readonly generalService: GeneralService,
    private readonly configService: ConfigService
  ) {
    this.cacheTTL = +(configService.get<string>('SCORE_CACHE_TTL') ?? 30000);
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
  async updateRank(usersConfigId: number, newRank: number): Promise<Score | null> {
    const currentScore = await this.findByUsersConfigId(usersConfigId);
    if (!currentScore) return null;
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

    //remove if it is stored in the cache
    await this.cacheManager.del(`score-${usersConfigId}`);

    return this.prisma.score.update({
      where: { id: currentScore!.id, usersConfigId },
      data: {
        attack: this.generalService.calculateNewAverage(currentScore!.attack, currentScore!.count + 1, newScore.attack),
        defense: this.generalService.calculateNewAverage(
          currentScore!.defense,
          currentScore!.count + 1,
          newScore.defense
        ),
        count: currentScore!.count < 47 ? { increment: 1 } : undefined,
      },
    });
  }
}
