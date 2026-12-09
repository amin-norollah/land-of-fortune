import { NestFactory } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './shared/filters/HttpExceptionFilter';
import { ResponseInterceptor } from './shared/interceptors/response.interceptor';
import * as compression from 'compression';

import * as dotenv from 'dotenv';
import helmet from 'helmet';
import { ValidationPipe } from '@nestjs/common';
import { WhitelistMiddleware } from './shared/middlewares/whitelist.middleware';

//load environment variables from another env
dotenv.config({ path: '.nofoz.env' });

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api/v1.2');

  //swagger only in dev mode
  if (process.env.NODE_ENV !== 'production') {
    app.enableCors();

    const config = new DocumentBuilder().setTitle('Land of Fortune').setVersion('1.2').addBearerAuth().build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('swagger', app, document, {
      jsonDocumentUrl: 'swagger/json',
    });
  } else {
    app.enableCors({
      origin: ['https://api.fortunehunters.org', 'https://app.fortunehunters.org'],
      methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
      credentials: true,
    });
  }

  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalInterceptors(new ResponseInterceptor());
  app.use(compression());
  app.use(helmet());

  //WhitelistMiddleware globally
  app.use(new WhitelistMiddleware().use);

  //protecting from receiving incorrect data
  app.useGlobalPipes(new ValidationPipe());

  await app.listen(process.env.SERVER_PORT ?? 3000, () => {
    if (process.env.NODE_ENV !== 'production') {
      console.log(`\n✅ Server run on port: \n✅ http://localhost:${process.env.SERVER_PORT}/swagger\n`);
    } else {
      console.log('\n✅ Server has started successfully ✅\n');
    }
  });
}
bootstrap()
  .then(() => {})
  .catch(() => {});
