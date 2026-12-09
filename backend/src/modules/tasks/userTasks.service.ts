import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { PrismaService } from 'src/shared/services/prisma.service';
import { UserTasks, UserTasksCompleted } from '@prisma/client';
import { CreateUserTasksDto } from './models/tasks.dto';
import { CustomCacheManagerService } from '../cache/cachManager.service';
@Injectable()
export class UserTasksService {
  readonly cacheTTL: number;

  constructor(
    private prisma: PrismaService,
    private readonly cacheManager: CustomCacheManagerService,
    private readonly configService: ConfigService
  ) {
    this.cacheTTL = +(configService.get<string>('TASKS_CACHE_TTL') ?? 30000);
  }

  /**
   *
   */
  async findOne(usersConfigId: number, taskId: number): Promise<UserTasks | undefined> {
    const tasks = await this.findAll(usersConfigId);
    return tasks.find((task) => task.tasksId === taskId);
  }

  /**
   *
   */
  async findAll(usersConfigId: number): Promise<UserTasks[]> {
    //cache section
    let tasks = await this.cacheManager.get<UserTasks[]>(`tasks-${usersConfigId}`);
    if (tasks) return tasks;

    //find all tasks
    tasks = await this.prisma.userTasks.findMany({
      where: {
        usersConfigId: usersConfigId,
      },
    });

    await this.cacheManager.set(`tasks-${usersConfigId}`, tasks, this.cacheTTL);
    return tasks;
  }

  /**
   *
   */
  async findCompleted(usersConfigId: number): Promise<UserTasksCompleted | null> {
    //cache section
    let completed = await this.cacheManager.get<UserTasksCompleted>(`tasks-com-${usersConfigId}`);
    if (completed) return completed;

    //find all tasks
    completed = await this.prisma.userTasksCompleted.findFirst({
      where: {
        usersConfigId: usersConfigId,
      },
    });

    await this.cacheManager.set(`tasks-com-${usersConfigId}`, completed, this.cacheTTL);
    return completed;
  }

  /**
   *
   */
  async create(usersConfigId: number, createDto: CreateUserTasksDto): Promise<UserTasks> {
    const tasks = await this.findAll(usersConfigId);

    //create user tasks
    const tmp = await this.prisma.userTasks.create({
      data: { ...createDto, usersConfigId: usersConfigId },
    });
    tasks.push(tmp);

    await this.cacheManager.set(`tasks-${usersConfigId}`, tasks, this.cacheTTL);

    return tmp;
  }

  /**
   *
   */
  async claim(usersConfigId: number, taskId: number, userTasksId?: number): Promise<void> {
    //remove user task in db and cache
    if (userTasksId) {
      await this.prisma.userTasks.delete({
        where: { id: userTasksId, usersConfigId },
      });
      let tasks = await this.findAll(usersConfigId);
      tasks = tasks.filter((task) => task.id !== userTasksId);
      await this.cacheManager.set(`tasks-${usersConfigId}`, tasks, this.cacheTTL);
    }

    //handle completed tasks
    const completed = await this.findCompleted(usersConfigId);
    const data = completed ? completed.tasks + ',' + taskId : taskId.toString();
    if (completed)
      await this.prisma.userTasksCompleted.update({
        where: { usersConfigId },
        data: { tasks: data },
      });
    else
      await this.prisma.userTasksCompleted.create({
        data: { tasks: data, usersConfigId: usersConfigId },
      });

    //update completed tasks in cache
    await this.cacheManager.set(`tasks-com-${usersConfigId}`, { ...completed, tasks: data }, this.cacheTTL);
  }
}
