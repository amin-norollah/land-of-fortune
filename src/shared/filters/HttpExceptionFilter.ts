import { ExceptionFilter, Catch, ArgumentsHost, HttpException, HttpStatus, Logger } from '@nestjs/common';

interface IErrorResponse<T> {
  status: number;
  message: string;
  detail?: string[];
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
    const exceptionMessage = exception.getResponse();

    const customResponse: IErrorResponse<any> = {
      status,
      message: exception.message,
      detail: typeof exceptionMessage === 'string' ? exceptionMessage : (exceptionMessage as any)?.message,
    };

    // Extract sender's IP address
    const senderIp = request.ip || 'IP not available';

    // Set headers to deceive attackers into thinking your backend is PHP-based
    const setDeceptiveHeaders = (status: number) => {
      response.setHeader('X-Powered-By', 'PHP/7.4.3');
      response.setHeader('Server', 'Apache/2.4.41 (RHEL 6.5)');
      response.setHeader('X-PHP-Response-Code', status);
      response.removeHeader('ETag');
    };

    if (status === HttpStatus.UNAUTHORIZED) {
      setDeceptiveHeaders(status);
      customResponse.message = 'Unauthorized access';
    } else if (status === HttpStatus.FORBIDDEN) {
      setDeceptiveHeaders(status);
      customResponse.message = 'Forbidden access';
    }

    //using logger to save bug report with its stack
    if (status === HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error(`Request method: ${request.method}`);
      this.logger.error(`Request URL: ${request.url}`);
      this.logger.error(`Request body: ${JSON.stringify(request.body)}`);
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
