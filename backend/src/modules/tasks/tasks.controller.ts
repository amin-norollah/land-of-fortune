import { BadRequestException, Controller, Get, Param, Put, Post, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import { JwtGuard } from '../auth/jwt.guard';
import { TasksService } from './tasks.service';
import { UserPayload, IUserPayload } from 'src/shared/decorators/user-payload.decorator';
import { UserTasksService } from './userTasks.service';
import { GetTasksDto } from './models/tasks.dto';
import { CoinService } from '../resource/coin.service';
import { UserTasks } from '@prisma/client';
import { FriendsService } from '../friends/friends.service';
import { ResourceService } from '../resource/resource.service';
import { ResourceFixTypes } from 'src/shared/types/resourceTypes.type';
import { IsIntPipe } from 'src/shared/pipes/isIntPipe.pipe';

@ApiTags('tasks')
@Controller('tasks')
@UseGuards(ThrottlerGuard)
@UseGuards(JwtGuard)
@ApiBearerAuth()
export class TasksController {
  constructor(
    private tasksService: TasksService,
    private userTasksService: UserTasksService,
    private coinService: CoinService,
    private friendsService: FriendsService,
    private resourceService: ResourceService
  ) {}

  /**
   *
   */
  @ApiOperation({
    summary: 'Get all tasks',
  })
  @Get()
  async getTasks(@UserPayload() user: IUserPayload): Promise<GetTasksDto[]> {
    const tasks = await this.tasksService.findAll();
    const userTasks = await this.userTasksService.findAll(user.configId);
    const completedTasks = (await this.userTasksService.findCompleted(user.configId))?.tasks.split(',') || [];

    return tasks.map((task) => {
      const userTask = userTasks.find((x) => x.tasksId === task.id);
      const isTaskCompleted = completedTasks.some((x) => x === task.id.toString());
      return {
        ...task,
        createdAt: undefined,
        link: task.link || undefined,
        condition: task.condition || undefined,
        userTasksId: userTask?.id,
        claimed: isTaskCompleted,
        finishedAt: userTask?.finishedAt,
      };
    });
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Add new request for task that needs to be queued',
  })
  @Post('/:id')
  async addUserTask(
    @UserPayload() user: IUserPayload,
    @Param('id', new IsIntPipe()) taskId: number
  ): Promise<UserTasks> {
    //get task
    const task = await this.tasksService.findOne(+taskId);
    if (!task) {
      throw new BadRequestException('Task does not exist!');
    }
    if (!task.check) {
      throw new BadRequestException('Task does not need to be queued!');
    }

    return this.userTasksService.create(user.configId, {
      // 15 min later
      finishedAt: new Date(Date.now() + 15 * 60 * 1000),
      tasksId: +taskId,
    });
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Claim the user task',
  })
  @Put('/:id')
  async claimTask(@UserPayload() user: IUserPayload, @Param('id', new IsIntPipe()) taskId: number): Promise<void> {
    //get task
    const task = await this.tasksService.findOne(+taskId);
    if (!task) {
      throw new BadRequestException('Task does not exist!');
    }

    //for time based tasks
    let userTask: UserTasks | undefined;
    if (task.check) {
      userTask = await this.userTasksService.findOne(user.configId, +taskId);
      if (!userTask) {
        throw new BadRequestException('This task is not claimable!');
      }
      if (Date.now() < new Date(userTask.finishedAt).getTime()) {
        throw new BadRequestException('It appears that you have not completed the task.');
      }
    }
    //for tasks needs further checks (they were checked before in the front-end side)
    else {
      const condition = task.condition ? JSON.parse(task.condition) : '';

      //front-end check
      let fail = false;
      switch (task.code) {
        case 'referral':
          const friend: any[] = await this.friendsService.findAllReferences(user.configId);
          fail = friend.length < condition.invites;
          break;

        case 'game.resource':
          //get resource title
          const firstKey = Object.keys(condition)[0];
          const resource = await this.resourceService.findOneByResourceTypeName(
            user.configId,
            firstKey as ResourceFixTypes
          );
          fail = resource.data ? resource.data.amount < condition[firstKey] : true;
          break;
      }
      if (fail) {
        throw new BadRequestException('It appears that you have not completed the task.');
      }
    }

    //prevent user to claim previous claimed rewards
    const completed = await this.userTasksService.findCompleted(user.configId);
    if (completed?.tasks.split(',').some((x) => x === taskId.toString())) {
      throw new BadRequestException('User is not permitted to claim this task!');
    }

    //assign reward (just coin)
    await this.coinService.updateAmount(user.configId, 'add', task.reward);

    //complete user task
    await this.userTasksService.claim(user.configId, +taskId, userTask?.id);
  }
}
