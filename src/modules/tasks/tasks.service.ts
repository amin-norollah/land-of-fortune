import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { PrismaService } from 'src/shared/services/prisma.service';
import { Tasks } from '@prisma/client';
import { CustomCacheManagerService } from '../cache/cachManager.service';
@Injectable()
export class TasksService {
  cacheTTL: number = 30000;

  constructor(
    private prisma: PrismaService,
    private readonly cacheManager: CustomCacheManagerService,
    private readonly configService: ConfigService
  ) {
    this.cacheTTL = +configService.get<string>('TASKS_CACHE_TTL');
  }

  /**
   *
   */
  async findOne(taskId: number): Promise<Tasks | undefined> {
    const tasks = await this.findAll();
    return tasks.find((task) => task.id === taskId);
  }

  /**
   *
   */
  async findAll(): Promise<Tasks[]> {
    //cache section
    let tasks = await this.cacheManager.get<Tasks[]>('tasks');
    if (tasks) return tasks;

    //find all tasks
    tasks = await this.prisma.tasks.findMany({});

    await this.cacheManager.set('tasks', tasks, this.cacheTTL);
    return tasks;
  }

  /**
   *
   */
  //   async createTask(createDto: CreateTasksDto): Promise<Tasks> {
  //     await this.cacheManager.del('tasks');
  //     return this.prisma.tasks.create({ data: createDto });
  //   }
}
