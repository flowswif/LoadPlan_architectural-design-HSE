CREATE TABLE IF NOT EXISTS device_types (
    code text NOT NULL PRIMARY KEY,
    label text NOT NULL,
    archived boolean NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS conditions (
    code text NOT NULL PRIMARY KEY,
    label text NOT NULL
);

CREATE TABLE IF NOT EXISTS rule_versions (
    device_type text NOT NULL REFERENCES device_types(code),
    version integer NOT NULL CHECK (version > 0),
    base_kopecks integer NOT NULL CHECK (base_kopecks >= 0),
    PRIMARY KEY (device_type, version)
);

CREATE TABLE IF NOT EXISTS active_rules (
    device_type text NOT NULL PRIMARY KEY,
    version integer NOT NULL,
    FOREIGN KEY (device_type, version) REFERENCES rule_versions(device_type, version)
);

CREATE TABLE IF NOT EXISTS condition_rates (
    device_type text NOT NULL,
    version integer NOT NULL,
    condition text NOT NULL REFERENCES conditions(code),
    percent integer NOT NULL CHECK (percent BETWEEN 0 AND 100),
    PRIMARY KEY (device_type, version, condition),
    FOREIGN KEY (device_type, version) REFERENCES rule_versions(device_type, version)
);

CREATE TABLE IF NOT EXISTS estimates (
    id uuid NOT NULL PRIMARY KEY,
    device_type text NOT NULL,
    version integer NOT NULL,
    condition text NOT NULL,
    amount_kopecks integer NOT NULL CHECK (amount_kopecks >= 0),
    created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (device_type, version, condition)
        REFERENCES condition_rates(device_type, version, condition)
);
