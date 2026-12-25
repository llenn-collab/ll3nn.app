ALTER TABLE placements ADD COLUMN groupPath TEXT CHECK(groupPath IS NULL OR json_valid(groupPath));
ALTER TABLE placements ADD COLUMN contentScale REAL NOT NULL DEFAULT 1 CHECK(contentScale>0);
PRAGMA user_version=8;
