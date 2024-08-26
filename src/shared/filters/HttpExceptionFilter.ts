import { ExceptionFilter, Catch, ArgumentsHost, HttpException, HttpStatus, Logger } from '@nestjs/common';

interface IErrorResponse<T> {
  status: number;
  message: string;
  data?: T;
}

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();
    const status = exception.getStatus();

    const customResponse: IErrorResponse<any> = {
      status,
      message: exception.message,
    };

    if (status === HttpStatus.UNAUTHORIZED) {
      customResponse.message = 'Unauthorized access';
    } else if (status === HttpStatus.FORBIDDEN) {
      customResponse.message = 'Forbidden access';
    }

    //using logger to save bug report with its stack
    this.logger.error(
      `${status}: ${JSON.stringify(customResponse.message)}`,
      exception instanceof Error ? exception.stack : ''
    );

    response.status(status).json(customResponse);
  }
}
