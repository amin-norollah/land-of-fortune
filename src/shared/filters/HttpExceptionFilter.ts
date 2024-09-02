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
    const request: any = ctx.getRequest<Request>();
    const response = ctx.getResponse();
    const status = exception.getStatus();

    const customResponse: IErrorResponse<any> = {
      status,
      message: exception.message,
    };

    // Extract sender's IP address
    const senderIp = request.ip || 'IP not available';

    if (status === HttpStatus.UNAUTHORIZED) {
      customResponse.message = 'Unauthorized access';
    } else if (status === HttpStatus.FORBIDDEN) {
      customResponse.message = 'Forbidden access';
    }

    //using logger to save bug report with its stack
    if (status === HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error(
        `${status} - ${customResponse.message} | ID: ${request.user?.sub}`,
        exception instanceof Error ? exception.stack : ''
      );
    } else if (status === HttpStatus.UNAUTHORIZED || status === HttpStatus.FORBIDDEN) {
      this.logger.error(`${status} - ${customResponse.message} | IP: ${senderIp}`);
    } else {
      //for other statuses, just log the message without the stack trace
      this.logger.error(`${status} - ${customResponse.message} | ID: ${request.user?.sub}`);
    }

    response.status(status).json(customResponse);
  }
}
