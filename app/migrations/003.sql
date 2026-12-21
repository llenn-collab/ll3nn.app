ALTER TABLE workspaces ADD COLUMN trashedAt INTEGER;
ALTER TABLE workspaces ADD COLUMN lifecycle INTEGER NOT NULL DEFAULT 0;
CREATE INDEX workspaces_trash ON workspaces(trashedAt);
PRAGMA user_version=3;
