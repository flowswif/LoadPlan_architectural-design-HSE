INSERT INTO device_types (code, label) VALUES
    ('phone', 'Смартфон'), ('tablet', 'Планшет')
ON CONFLICT DO NOTHING;

INSERT INTO conditions (code, label) VALUES
    ('good', 'Исправное'), ('worn', 'С заметным износом'), ('broken', 'Неисправное')
ON CONFLICT DO NOTHING;

INSERT INTO rule_versions (device_type, version, base_kopecks) VALUES
    ('phone', 1, 1200000), ('phone', 2, 1000000)
ON CONFLICT DO NOTHING;

INSERT INTO active_rules (device_type, version) VALUES ('phone', 2)
ON CONFLICT DO NOTHING;

INSERT INTO condition_rates (device_type, version, condition, percent) VALUES
    ('phone', 1, 'good', 100),
    ('phone', 2, 'good', 100), ('phone', 2, 'worn', 65), ('phone', 2, 'broken', 0)
ON CONFLICT DO NOTHING;
