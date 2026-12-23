ALTER TABLE workspaces ADD COLUMN purgedAt INTEGER;
CREATE INDEX workspaces_purged ON workspaces(purgedAt);
PRAGMA user_version=6;
