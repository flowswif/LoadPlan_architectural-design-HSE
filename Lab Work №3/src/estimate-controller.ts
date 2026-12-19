import { readFile } from 'node:fs/promises';
import { BadRequestException, Body, Controller, Get, Header, NotFoundException, Post } from '@nestjs/common';
import { CatalogService } from './catalog';

@Controller()
export class EstimateController {
  constructor(private readonly catalog: CatalogService) {}

  @Get()
  @Header('Content-Type', 'text/html; charset=utf-8')
  showForm() {
    return readFile('src/client.html', 'utf8');
  }

  @Post('estimates')
  async create(@Body() body: unknown) {
    const input = body as Record<string, unknown> | null;
    const deviceType = input?.deviceType;
    const condition = input?.condition;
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
