function calculatePrice(rule) {
  return Math.round((rule.baseKopecks * rule.percent) / 100);
}

module.exports = { calculatePrice };
