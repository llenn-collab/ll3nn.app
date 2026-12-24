CREATE TABLE agent_grants (id TEXT PRIMARY KEY, name TEXT NOT NULL, tokenHash TEXT NOT NULL UNIQUE, workspaceIds TEXT NOT NULL CHECK(json_valid(workspaceIds)), level TEXT NOT NULL CHECK(level IN ('Read','Create','Edit','Manage','Full')), revoked INTEGER NOT NULL DEFAULT 0);
CREATE TABLE agent_requests (id TEXT PRIMARY KEY, agentId TEXT NOT NULL, agentName TEXT NOT NULL, requestId TEXT NOT NULL, digest TEXT NOT NULL, version INTEGER NOT NULL, body TEXT NOT NULL CHECK(json_valid(body)), updatedAt INTEGER NOT NULL, UNIQUE(agentId,requestId));
CREATE TRIGGER authored_agent_requests_insert AFTER INSERT ON agent_requests BEGIN UPDATE metadata SET value=CAST(CAST(value AS INTEGER)+1 AS TEXT) WHERE key='changeSerial'; END;
CREATE TRIGGER authored_agent_requests_update AFTER UPDATE ON agent_requests BEGIN UPDATE metadata SET value=CAST(CAST(value AS INTEGER)+1 AS TEXT) WHERE key='changeSerial'; END;
PRAGMA user_version=7;
