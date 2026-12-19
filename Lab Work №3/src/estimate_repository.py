class EstimateRepository:
    def __init__(self, database):
        self.database = database

    def find_active_rule(self, device_type, condition):
        rows = self.database.query(
            """
            SELECT rv.version, rv.base_kopecks, cr.percent
              FROM device_types dt
              JOIN active_rules ar ON ar.device_type = dt.code
              JOIN rule_versions rv
                ON rv.device_type = ar.device_type AND rv.version = ar.version
              JOIN condition_rates cr
                ON cr.device_type = rv.device_type AND cr.version = rv.version
             WHERE dt.code = ? AND cr.condition = ? AND NOT dt.archived
            """,
            (device_type, condition),
        )
        return rows[0] if rows else None

    def save(self, estimate):
        self.database.query(
            """
            INSERT INTO estimates (id, device_type, version, condition, amount_kopecks)
            VALUES (?, ?, ?, ?, ?)
            """,
            (
                estimate["id"], estimate["deviceType"], estimate["version"],
                estimate["condition"], estimate["amountKopecks"],
            ),
        )
