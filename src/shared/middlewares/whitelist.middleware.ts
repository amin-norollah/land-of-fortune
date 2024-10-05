import { Injectable, NestMiddleware, HttpException, HttpStatus } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class WhitelistMiddleware implements NestMiddleware {
  // Define the allowed route prefixes here
  private readonly whitelist = [
    '/api/v1/health',
    '/api/v1/auth',
    '/api/v1/users/config',
    '/api/v1/maps',
    '/api/v1/attacks',
    '/api/v1/villages',
    '/api/v1/tasks',
    '/api/v1/resource',
    '/api/v1/friends',
    '/api/v1/buildings',
    '/api/v1/configs/statics',
    '/api/v1/people',
  ];

  use(req: Request, res: Response, next: NextFunction) {
    const isWhitelisted = this.whitelist.some((routePrefix) => req.path.startsWith(routePrefix));

    if (!isWhitelisted) {
      throw new HttpException('Forbidden', HttpStatus.FORBIDDEN);
    }
    next();
  }
}
