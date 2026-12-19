const { randomUUID } = require('node:crypto');
const { calculatePrice } = require('./estimate');

class CatalogService {
  /**
   * @param {{findActiveRule: Function}} rules
   * @param {{save: Function}} estimates
   */
  constructor(rules, estimates) {
    this.rules = rules;
    this.estimates = estimates;
  }

  async estimate(request) {
    const rule = await this.rules.findActiveRule(request);
    if (!rule) return null;

    const estimate = {
      ...request,
      id: randomUUID(),
      version: rule.version,
      amountKopecks: calculatePrice(rule),
    };
    await this.estimates.save(estimate);
    return estimate;
  }
}

module.exports = { CatalogService };
