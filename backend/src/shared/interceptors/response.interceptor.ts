import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

interface ISuccessResponse<T> {
  status: number;
  data: T | null;
}

@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<T, ISuccessResponse<T>> {
  intercept(context: ExecutionContext, next: CallHandler): Observable<ISuccessResponse<T>> {
    return next.handle().pipe(
      map((data) => ({
        status: context.switchToHttp().getResponse().statusCode,
        data,
      }))
    );
  }
}
