import { Injectable, NestMiddleware, HttpException, HttpStatus } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class WhitelistMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    // Define the allowed route prefixes
    const isWhitelisted = [
      '/api/v1.2/health',
      '/api/v1.2/auth',
      '/api/v1.2/users/config',
      '/api/v1.2/maps',
      '/api/v1.2/attacks',
      '/api/v1.2/villages',
      '/api/v1.2/tasks',
      '/api/v1.2/resource',
      '/api/v1.2/friends',
      '/api/v1.2/buildings',
      '/api/v1.2/configs/statics',
      '/api/v1.2/people',
    ].some((routePrefix) => req.path.startsWith(routePrefix));

    if (!isWhitelisted) {
      throw new HttpException('Forbidden', HttpStatus.FORBIDDEN);
    }
    next();
  }
}
