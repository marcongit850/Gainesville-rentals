-- Gainesville Rentals initial schema

CREATE TABLE properties (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  address TEXT NOT NULL,
  zillow_url TEXT,
  beds REAL,
  baths REAL,
  sqft INTEGER,
  rent INTEGER,
  notes TEXT,
  description TEXT,
  published INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  thumbnail_r2_key TEXT,
  video_r2_key TEXT,
  video_poster_r2_key TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_properties_published_sort ON properties (published, sort_order, id);
CREATE INDEX idx_properties_sort ON properties (sort_order, id);

CREATE TABLE property_photos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  property_id INTEGER NOT NULL,
  r2_key TEXT NOT NULL UNIQUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  alt TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE
);

CREATE INDEX idx_property_photos_property_sort ON property_photos (property_id, sort_order, id);

CREATE TABLE magic_links (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_magic_links_expires ON magic_links (expires_at);

CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_sessions_expires ON sessions (expires_at);

CREATE TABLE repair_requests (
  id TEXT PRIMARY KEY,
  renter_name TEXT NOT NULL,
  property_id INTEGER,
  property_name TEXT,
  street_address TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  issues_json TEXT NOT NULL,
  photo_keys_json TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'open',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE SET NULL
);

CREATE INDEX idx_repair_requests_created ON repair_requests (created_at DESC);
CREATE INDEX idx_repair_requests_status ON repair_requests (status, created_at DESC);
