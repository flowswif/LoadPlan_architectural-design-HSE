import 'reflect-metadata';
import { Module, OnApplicationShutdown } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { CatalogService } from './catalog';
import { openDatabase } from './database';
import { EstimateController } from './estimate-controller';
import { EstimateRepository } from './estimate-repository';

@Module({
  controllers: [EstimateController],
  providers: [
    {
      provide: CatalogService,
      inject: [EstimateRepository],
      useFactory: (repository: EstimateRepository) => new CatalogService(repository, repository),
    },
    {
      provide: EstimateRepository,
      useFactory: () => new EstimateRepository(database),
    },
  ],
})
class ApiModule implements OnApplicationShutdown {
  async onApplicationShutdown() {
    await database.close();
  }
}

const database = openDatabase();

async function main() {
  const app = await NestFactory.create(ApiModule, { abortOnError: false });
  app.enableShutdownHooks();
  await app.listen(Number(process.env.PORT ?? 3000), '127.0.0.1');
}

main().catch(async (error: unknown) => {
  console.error(error);
  await database.close();
  process.exitCode = 1;
});
