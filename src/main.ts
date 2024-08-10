import { NestFactory } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './shared/filters/HttpExceptionFilter';
import { ResponseInterceptor } from './shared/interceptors/response.interceptor';
import * as compression from 'compression';

import * as dotenv from 'dotenv';
dotenv.config();

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api/v1');
  app.enableCors();

  const config = new DocumentBuilder()
    .setTitle('Psycho Realm')
    .setDescription('The API description')
    .setVersion('1.0')
    .addTag('maps')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document);

  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalInterceptors(new ResponseInterceptor());
  app.use(compression());

  await app.listen(process.env.SERVER_PORT, () => {
    console.log(`\n✅ Server run on port: \n✅ http://localhost:${process.env.SERVER_PORT}/api\n`);
  });
}
bootstrap();
