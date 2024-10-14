import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/shared/services/prisma.service';
import { Score } from '@prisma/client';
import { UpdateUserScoresDto } from './dtos/userScores.dto';

import { GeneralService } from 'src/shared/services/general.service';

@Injectable()
export class UsersScoreService {
  constructor(
    private prisma: PrismaService,
    private readonly generalService: GeneralService
  ) {}

  /**
   *
   */
  async findByUsersConfigId(usersConfigId: number): Promise<Score | null> {
    return this.prisma.score.findFirst({ where: { usersConfigId } });
  }

  /**
   *
   */
  async updateRank(usersConfigId: number, newRank: number): Promise<Score | null> {
    const currentScore = await this.findByUsersConfigId(usersConfigId);
    if (!currentScore) return null;
    const updatedRank: UpdateUserScoresDto = { rank: newRank };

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

    const attack = this.generalService.calculateNewAverage(
      currentScore!.attack,
      currentScore!.count + 1,
      newScore.attack
    );
    const defense = this.generalService.calculateNewAverage(
      currentScore!.defense,
      currentScore!.count + 1,
      newScore.defense
    );

    return this.prisma.score.update({
      where: { id: currentScore!.id, usersConfigId },
      data: {
        attack,
        defense,
        count: currentScore!.count < 47 ? { increment: 1 } : undefined,
      },
    });
  }
}
