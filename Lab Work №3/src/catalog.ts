import { randomUUID } from 'node:crypto';
import { calculatePrice, Estimate, EstimateRequest, PriceRule } from './estimate';

export interface ActiveRuleReader {
  findActiveRule(request: EstimateRequest): Promise<PriceRule | null>;
}

export interface EstimateWriter {
  save(estimate: Estimate): Promise<void>;
}

export class CatalogService {
  constructor(
    private readonly rules: ActiveRuleReader,
    private readonly estimates: EstimateWriter,
  ) {}

  async estimate(request: EstimateRequest): Promise<Estimate | null> {
    const rule = await this.rules.findActiveRule(request);
    if (!rule) return null;

    const estimate: Estimate = {
      ...request,
      id: randomUUID(),
      version: rule.version,
      amountKopecks: calculatePrice(rule),
    };
    await this.estimates.save(estimate);
    return estimate;
  }
}
