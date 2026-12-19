export interface EstimateRequest {
  deviceType: string;
  condition: string;
}

export interface PriceRule {
  version: number;
  baseKopecks: number;
  percent: number;
}

export interface Estimate extends EstimateRequest {
  id: string;
  version: number;
  amountKopecks: number;
}

export function calculatePrice(rule: PriceRule): number {
  return Math.round((rule.baseKopecks * rule.percent) / 100);
}
