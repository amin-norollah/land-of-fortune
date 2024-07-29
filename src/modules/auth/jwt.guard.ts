import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Observable } from 'rxjs';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from 'src/shared/services/config.service';

@Injectable()
export class JwtGuard implements CanActivate {
  constructor(
    private readonly configService: ConfigService,
    private readonly jwtService: JwtService
  ) {}

  canActivate(context: ExecutionContext): boolean | Promise<boolean> | Observable<boolean> {
    const request = context.switchToHttp().getRequest();
    const token = this.extractTokenFromRequest(request);

    try {
      const payload = this.jwtService.verify(token, {
        secret: this.configService.get<string>('JWT_SECRET'),
      });
      request.user = payload;
      return true;
    } catch (error) {
      return false;
    }
  }

  private extractTokenFromRequest(request: any): string {
    let token = null;

    if (request.headers.authorization) {
      const [type, credentials] = request.headers.authorization.split(' ');
      if (type.toLowerCase() === 'bearer') {
        token = credentials;
      }
    }

    return token;
  }
}
