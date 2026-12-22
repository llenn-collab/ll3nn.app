CREATE TABLE sections (
 id TEXT PRIMARY KEY, workspaceId TEXT NOT NULL REFERENCES workspaces(id),
 parentId TEXT REFERENCES sections(id) DEFERRABLE INITIALLY DEFERRED,
 title TEXT NOT NULL CHECK(length(trim(title))>0), x REAL NOT NULL, y REAL NOT NULL,
 width REAL NOT NULL CHECK(width>=80), height REAL NOT NULL CHECK(height>=60),
 color TEXT NOT NULL DEFAULT 'neutral', collapsed INTEGER NOT NULL DEFAULT 0 CHECK(collapsed IN (0,1)),
 locked INTEGER NOT NULL DEFAULT 0 CHECK(locked IN (0,1)), CHECK(parentId IS NULL OR parentId<>id)
);
CREATE INDEX sections_workspace ON sections(workspaceId);
ALTER TABLE placements ADD COLUMN sectionId TEXT REFERENCES sections(id) DEFERRABLE INITIALLY DEFERRED;
CREATE INDEX placements_section ON placements(sectionId);
ALTER TABLE connections ADD COLUMN label TEXT NOT NULL DEFAULT '';
ALTER TABLE connections ADD COLUMN direction TEXT NOT NULL DEFAULT 'none' CHECK(direction IN ('none','forward','both'));
ALTER TABLE connections ADD COLUMN route TEXT NOT NULL DEFAULT 'curved' CHECK(route IN ('curved','straight','orthogonal'));
ALTER TABLE connections ADD COLUMN fromAnchor TEXT NOT NULL DEFAULT 'auto' CHECK(fromAnchor IN ('auto','top','right','bottom','left'));
ALTER TABLE connections ADD COLUMN toAnchor TEXT NOT NULL DEFAULT 'auto' CHECK(toAnchor IN ('auto','top','right','bottom','left'));
ALTER TABLE removed_connections ADD COLUMN label TEXT NOT NULL DEFAULT '';
ALTER TABLE removed_connections ADD COLUMN direction TEXT NOT NULL DEFAULT 'none' CHECK(direction IN ('none','forward','both'));
ALTER TABLE removed_connections ADD COLUMN route TEXT NOT NULL DEFAULT 'curved' CHECK(route IN ('curved','straight','orthogonal'));
ALTER TABLE removed_connections ADD COLUMN fromAnchor TEXT NOT NULL DEFAULT 'auto' CHECK(fromAnchor IN ('auto','top','right','bottom','left'));
ALTER TABLE removed_connections ADD COLUMN toAnchor TEXT NOT NULL DEFAULT 'auto' CHECK(toAnchor IN ('auto','top','right','bottom','left'));
CREATE TRIGGER authored_sections_insert AFTER INSERT ON sections BEGIN UPDATE metadata SET value=CAST(CAST(value AS INTEGER)+1 AS TEXT) WHERE key='changeSerial'; END;
CREATE TRIGGER authored_sections_update AFTER UPDATE ON sections BEGIN UPDATE metadata SET value=CAST(CAST(value AS INTEGER)+1 AS TEXT) WHERE key='changeSerial'; END;
CREATE TRIGGER authored_sections_delete AFTER DELETE ON sections BEGIN UPDATE metadata SET value=CAST(CAST(value AS INTEGER)+1 AS TEXT) WHERE key='changeSerial'; END;
PRAGMA user_version=4;
