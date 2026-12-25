
CREATE TABLE registrations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,

    guardian_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    district TEXT NOT NULL,
    address TEXT NOT NULL,
    education TEXT NOT NULL,

    data_consent INTEGER NOT NULL,
    guardian_consent INTEGER NOT NULL,
    gps_consent INTEGER NOT NULL,

    latitude REAL,
    longitude REAL,
    accuracy REAL,

    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_registrations_phone
ON registrations(phone);

CREATE INDEX idx_registrations_created
ON registrations(created_at);
