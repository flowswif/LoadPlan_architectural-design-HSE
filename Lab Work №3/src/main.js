require('reflect-metadata');
const { Module } = require('@nestjs/common');
const { NestFactory } = require('@nestjs/core');
const { CatalogService } = require('./catalog');
const { openDatabase } = require('./database');
const { EstimateController } = require('./estimate-controller');
const { EstimateRepository } = require('./estimate-repository');

class ApiModule {
  async onApplicationShutdown() {
    await database.close();
  }
}

const database = openDatabase();

Module({
  controllers: [EstimateController],
  providers: [
    {
      provide: CatalogService,
      inject: [EstimateRepository],
      useFactory: (repository) => new CatalogService(repository, repository),
    },
    {
      provide: EstimateRepository,
      useFactory: () => new EstimateRepository(database),
    },
  ],
})(ApiModule);

async function main() {
  const app = await NestFactory.create(ApiModule, { abortOnError: false });
  app.enableShutdownHooks();
  await app.listen(Number(process.env.PORT ?? 3000), '127.0.0.1');
}

main().catch(async (error) => {
  console.error(error);
  await database.close();
  process.exitCode = 1;
});
