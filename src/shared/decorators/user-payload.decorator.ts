import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';

export interface IUserPayload {
  id: string;
  username: string;
  configId: number;
  lang: string;
}

export const UserPayload = createParamDecorator((data: unknown, ctx: ExecutionContext) => {
  const request: any = ctx.switchToHttp().getRequest<Request>();
  return {
    id: request.user.sub,
    username: request.user.username,
    configId: request.user.configId,
    lang: request.user.lang,
  } as IUserPayload;
});
