const assert = require('node:assert/strict');
const { test } = require('node:test');
const { NestFactory } = require('@nestjs/core');
const { Module } = require('@nestjs/common');
const { readFile } = require('node:fs/promises');
const { CatalogService } = require('../dist/catalog');
const { openDatabase } = require('../dist/database');
const { EstimateController } = require('../dist/estimate-controller');
const { EstimateRepository } = require('../dist/estimate-repository');

test('UC-02 — форма, расчёт, запись, неподдерживаемый тип и неверный ввод', async () => {
  process.env.PGLITE_DIR ??= 'memory://';
  const database = openDatabase();
  let app;
  try {
    await database.executeScript(await readFile('src/sql/schema.sql', 'utf8'));
    await database.executeScript(await readFile('src/sql/demo.sql', 'utf8'));

    const repository = new EstimateRepository(database);
    class TestModule {}
    Module({
      controllers: [EstimateController],
      providers: [{ provide: CatalogService, useValue: new CatalogService(repository, repository) }],
    })(TestModule);
    app = await NestFactory.create(TestModule, { logger: false, abortOnError: false });
    await app.listen(0, '127.0.0.1');
    const url = await app.getUrl();
    const form = await fetch(url);
    assert.equal(form.status, 200);
    assert.match(await form.text(), /Предварительная оценка устройства/u);

    const post = (body) => fetch(url + '/estimates', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    const response = await post({ deviceType: 'phone', condition: 'worn' });
    assert.equal(response.status, 201);
    const quote = await response.json();
    assert.equal(quote.amountKopecks, 650000);
    assert.equal(quote.version, 2);
    assert.equal(quote.currency, 'RUB');

    const zero = await post({ deviceType: 'phone', condition: 'broken' });
    assert.equal(zero.status, 201);
    assert.equal((await zero.json()).amountKopecks, 0);
    assert.equal((await post({ deviceType: 'tablet', condition: 'good' })).status, 404);
    assert.equal((await post({ deviceType: 'phone', condition: 'unknown' })).status, 404);
    assert.equal((await post({ deviceType: 'phone' })).status, 400);

    await database.query('UPDATE device_types SET archived = true WHERE code = $1', ['phone']);
    assert.equal((await post({ deviceType: 'phone', condition: 'worn' })).status, 404);

    const stored = await database.query('SELECT version, amount_kopecks FROM estimates WHERE id = $1', [quote.id]);
    assert.deepEqual(stored.rows, [{ version: 2, amount_kopecks: 650000 }]);
    const allEstimates = await database.query('SELECT id FROM estimates', []);
    assert.equal(allEstimates.rows.length, 2);
  } finally {
    try {
      await app?.close();
    } finally {
      await database.close();
    }
  }
});
