import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';

export interface IUserPayload {
  id: string;
  username: string;
}

export const UserPayload = createParamDecorator((data: unknown, ctx: ExecutionContext) => {
  const request: any = ctx.switchToHttp().getRequest<Request>();
  return {
    id: request.user.sub,
    username: request.user.username,
  } as IUserPayload;
});
