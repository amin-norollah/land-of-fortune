import { $Enums } from '@prisma/client';

export class CreateTasksDto {
  command: $Enums.TaskCommands;
  image: string;
  code: string;
  check: boolean;
  reward: number;
  link: string;
  condition: string;
}
export class CreateUserTasksDto {
  finishedAt: Date;
  tasksId: number;
}

export class GetTasksDto {
  id: number;
  command: $Enums.TaskCommands;
  image: string;
  code: string;
  check: boolean;
  reward: number;
  link?: string;
  condition?: string;
  userTasksId?: number;
  claimed?: boolean;
  finishedAt?: Date;
}
