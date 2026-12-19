require('reflect-metadata');
const { readFile } = require('node:fs/promises');
const { BadRequestException, Body, Controller, Get, Header, Inject, NotFoundException, Post } = require('@nestjs/common');
const { CatalogService } = require('./catalog');

class EstimateController {
  constructor(catalog) {
    this.catalog = catalog;
  }

  showForm() {
    return readFile('src/client.html', 'utf8');
  }

  async create(body) {
    const deviceType = body?.deviceType;
    const condition = body?.condition;
    const code = /^[a-z][a-z0-9-]{0,39}$/u;
    if (typeof deviceType !== 'string' || typeof condition !== 'string'
      || !code.test(deviceType) || !code.test(condition)) {
      throw new BadRequestException('Укажите коды типа устройства и состояния');
    }

    const estimate = await this.catalog.estimate({ deviceType, condition });
    if (!estimate) {
      throw new NotFoundException('Для выбранного типа и состояния нет действующего правила');
    }
    return { ...estimate, currency: 'RUB' };
  }
}

const routes = EstimateController.prototype;
const formRoute = Object.getOwnPropertyDescriptor(routes, 'showForm');
const estimateRoute = Object.getOwnPropertyDescriptor(routes, 'create');

Inject(CatalogService)(EstimateController, undefined, 0);
Controller()(EstimateController);
Get()(routes, 'showForm', formRoute);
Header('Content-Type', 'text/html; charset=utf-8')(routes, 'showForm', formRoute);
Post('estimates')(routes, 'create', estimateRoute);
Body()(routes, 'create', 0);

module.exports = { EstimateController };
