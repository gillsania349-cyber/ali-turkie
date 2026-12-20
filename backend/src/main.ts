import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors({
    origin: true,
    credentials: true,
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
  });
  const port = Number(process.env.PORT || 5000);
  await app.listen(port);
  console.log(`Pacha API listening on http://localhost:${port}`);
}

bootstrap();
