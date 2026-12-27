ALTER TABLE placements ADD COLUMN textRole TEXT CHECK(textRole IS NULL OR textRole IN ('heading','subheading','body','quotation','conclusion','question','insight','exception','principle'));
PRAGMA user_version=10;
