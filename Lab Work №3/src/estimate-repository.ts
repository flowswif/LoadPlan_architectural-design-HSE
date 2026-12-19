import type { ActiveRuleReader, EstimateWriter } from './catalog';
import type { Estimate, EstimateRequest, PriceRule } from './estimate';

export interface SqlClient {
  query<Row>(statement: string, parameters: unknown[]): Promise<{ rows: Row[] }>;
}

export class EstimateRepository implements ActiveRuleReader, EstimateWriter {
  constructor(private readonly db: SqlClient) {}

  async findActiveRule({ deviceType, condition }: EstimateRequest): Promise<PriceRule | null> {
    const result = await this.db.query<PriceRule>(
      `SELECT rv.version, rv.base_kopecks AS "baseKopecks", cr.percent
         FROM device_types dt
         JOIN active_rules ar ON ar.device_type = dt.code
         JOIN rule_versions rv ON (rv.device_type, rv.version) = (ar.device_type, ar.version)
         JOIN condition_rates cr ON (cr.device_type, cr.version) = (rv.device_type, rv.version)
        WHERE dt.code = $1 AND cr.condition = $2 AND NOT dt.archived`,
      [deviceType, condition],
    );
    return result.rows[0] ?? null;
  }

  async save(estimate: Estimate): Promise<void> {
    await this.db.query(
      `INSERT INTO estimates (id, device_type, version, condition, amount_kopecks)
       VALUES ($1, $2, $3, $4, $5)`,
      [estimate.id, estimate.deviceType, estimate.version, estimate.condition, estimate.amountKopecks],
    );
  }
}
