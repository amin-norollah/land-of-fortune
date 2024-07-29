import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from 'src/shared/services/prisma.service';
import { Scores } from '@prisma/client';
import { CreateUserScoresDto, UpdateUserScoresDto } from './dtos/userScores.dto';
import { ScoreType } from 'src/shared/types/score.type';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import { ConfigService } from 'src/shared/services/config.service';
import { IUserPayload } from 'src/shared/decorators/user-payload.decorator';

@Injectable()
export class UsersScoreService {
  cacheTTL: number = 30000;

  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private readonly configService: ConfigService
  ) {
    this.cacheTTL = +configService.get<string>('SCORE_CACHE_TTL');
  }

  /**
   *
   */
  async findByUserId(user: IUserPayload): Promise<Scores | null> {
    //cache section
    const cache = await this.cacheManager.get(user.username);
    if (cache) return cache as Scores;

    const scores = this.prisma.scores.findFirst({ where: { usersId: user.id } });
    await this.cacheManager.set(user.username, scores, this.cacheTTL);
    return scores;
  }

  /**
   *
   */
  async create(userId: string): Promise<Scores> {
    const createDto: CreateUserScoresDto = {
      rank: 100000,
      attack: 100,
      defense: 100,
      usersId: userId,
    };
    return this.prisma.scores.create({ data: createDto });
  }

  /**
   *
   */
  async updateRank(user: IUserPayload, newRank: number): Promise<Scores> {
    const currentScore = await this.findByUserId(user);
    const updatedRank: UpdateUserScoresDto = { rank: newRank };

    //remove if it is stored in the cache
    this.cacheManager.del(user.username);

    return this.prisma.scores.update({
      where: { id: currentScore.id, usersId: user.id },
      data: updatedRank,
    });
  }

  /**
   *
   */
  async updateScores(user: IUserPayload, newScore: { attack: ScoreType; defense: ScoreType }): Promise<Scores> {
    const currentScore = await this.findByUserId(user);
    const updatedScore: UpdateUserScoresDto = {
      attack: this.calculateNewAverage(currentScore.attack, 120, newScore.attack),
      defense: this.calculateNewAverage(currentScore.defense, 120, newScore.defense),
    };

    //remove if it is stored in the cache
    this.cacheManager.del(user.username);

    return this.prisma.scores.update({
      where: { id: currentScore.id, usersId: user.id },
      data: updatedScore,
    });
  }

  private calculateNewAverage(avg: number, sequenceLength: number, type: ScoreType): number | undefined {
    if (type === 'none') return undefined;

    const value = type === 'win' ? 1 : -1;
    return (avg * (sequenceLength - 1) + value) / sequenceLength;
  }
}
