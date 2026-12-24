ALTER TABLE placements ADD COLUMN widthMode TEXT NOT NULL DEFAULT 'manual' CHECK(widthMode IN ('auto','manual'));
ALTER TABLE placements ADD COLUMN textSize INTEGER CHECK(textSize IS NULL OR textSize IN (12,14,16,18,20,24,28,32));
ALTER TABLE placements ADD COLUMN deletedAt INTEGER;
PRAGMA user_version=5;
