import { ExceptionFilter, Catch, ArgumentsHost, HttpException, HttpStatus } from '@nestjs/common';

interface IErrorResponse<T> {
  status: number;
  message: string;
  data: T | null;
}

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();
    const status = exception.getStatus();

    const customResponse: IErrorResponse<any> = {
      status,
      message: exception.message,
      data: null,
    };

    if (status === HttpStatus.UNAUTHORIZED) {
      customResponse.message = 'Unauthorized access';
    } else if (status === HttpStatus.FORBIDDEN) {
      customResponse.message = 'Forbidden access';
    }

    response.status(status).json(customResponse);
  }
}
