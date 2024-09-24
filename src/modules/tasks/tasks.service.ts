import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from 'src/shared/services/config.service';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import { PrismaService } from 'src/shared/services/prisma.service';
import { Tasks } from '@prisma/client';
@Injectable()
export class TasksService {
  cacheTTL: number = 30000;

  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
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
