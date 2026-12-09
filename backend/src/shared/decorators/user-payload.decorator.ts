import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { SignupSourceType } from '@prisma/client';
import { Request } from 'express';

export interface IUserPayload {
  id: string;
  type: SignupSourceType;
  name: string;
  configId: number;
  lang: string;
}

export const UserPayload = createParamDecorator((data: unknown, ctx: ExecutionContext) => {
  const request: any = ctx.switchToHttp().getRequest<Request>();
  return {
    id: request.user.sub,
    type: request.user.type,
    name: request.user.name,
    configId: request.user.configId,
    lang: request.user.lang,
  } as IUserPayload;
});
