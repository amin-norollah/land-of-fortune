import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from 'src/shared/services/prisma.service';
import { Scores } from '@prisma/client';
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
  async findByUsersConfigId(usersConfigId: number): Promise<Scores | null> {
    //cache section
    const cache = await this.cacheManager.get(`score-${usersConfigId}`);
    if (cache) return cache as Scores;

    const scores = await this.prisma.scores.findFirst({ where: { usersConfigId } });
    await this.cacheManager.set(`score-${usersConfigId}`, scores, this.cacheTTL);
    return scores;
  }

  /**
   *
   */
  async create(usersConfigId: number): Promise<Scores> {
    const createDto: CreateUserScoresDto = {
      rank: 100000,
      attack: 0,
      defense: 0,
      usersConfigId: usersConfigId,
    };
    return this.prisma.scores.create({ data: createDto });
  }

  /**
   *
   */
  async updateRank(usersConfigId: number, newRank: number): Promise<Scores> {
    const currentScore = await this.findByUsersConfigId(usersConfigId);
    const updatedRank: UpdateUserScoresDto = { rank: newRank };

    //remove if it is stored in the cache
    await this.cacheManager.del(`score-${usersConfigId}`);

    return this.prisma.scores.update({
      where: { id: currentScore.id, usersConfigId },
      data: updatedRank,
    });
  }

  /**
   * updates from battle report service
   */
  async updateScores(usersConfigId: number, newScore: { attack?: number; defense?: number }): Promise<Scores> {
    const currentScore = await this.findByUsersConfigId(usersConfigId);
    const updatedScore: UpdateUserScoresDto = {
      attack: this.generalService.calculateNewAverage(currentScore.attack, 120, newScore.attack),
      defense: this.generalService.calculateNewAverage(currentScore.defense, 120, newScore.defense),
    };

    //remove if it is stored in the cache
    await this.cacheManager.del(`score-${usersConfigId}`);

    return this.prisma.scores.update({
      where: { id: currentScore.id, usersConfigId },
      data: updatedScore,
    });
  }
}
