from uuid import uuid4

from estimate import calculate_price


class CatalogService:
    def __init__(self, rules, estimates):
        self.rules = rules
        self.estimates = estimates

    def estimate(self, device_type, condition):
        rule = self.rules.find_active_rule(device_type, condition)
        if rule is None:
            return None

        version, base_kopecks, percent = rule
        estimate = {
            "id": str(uuid4()),
            "deviceType": device_type,
            "condition": condition,
            "version": version,
            "amountKopecks": calculate_price(base_kopecks, percent),
        }
        self.estimates.save(estimate)
        return estimate
