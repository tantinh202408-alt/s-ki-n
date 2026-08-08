import { createClient, Client } from "@libsql/client";

// Global database client instance singleton for Next.js hot-reloading
const globalForDb = globalThis as unknown as {
  db: Client | undefined;
};

export function getDb(): Client {
  if (globalForDb.db) {
    return globalForDb.db;
  }

  const url = process.env.TURSO_DATABASE_URL || "file:local.db";
  const authToken = process.env.TURSO_AUTH_TOKEN || undefined;

  const client = createClient({
    url,
    authToken,
  });

  if (process.env.NODE_ENV !== "production") {
    globalForDb.db = client;
  }

  return client;
}

export const CAMPAIGN_ID = "default_campaign";

/**
 * Initializes database schema and default campaign record if not already present.
 */
export async function initDb(): Promise<void> {
  const db = getDb();

  await db.batch([
    `CREATE TABLE IF NOT EXISTS campaigns (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      max_participants INTEGER NOT NULL DEFAULT 50,
      max_winners INTEGER NOT NULL DEFAULT 5,
      status TEXT NOT NULL DEFAULT 'OPEN', -- OPEN, FULL, COMPLETED
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );`,

    `CREATE TABLE IF NOT EXISTS participants (
      id TEXT PRIMARY KEY,
      campaign_id TEXT NOT NULL,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      zalo_confirmed INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL DEFAULT 'REGISTERED', -- REGISTERED, SPINNING, NON_WINNER, PENDING_REVIEW, APPROVED, REJECTED
      spin_result TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY(campaign_id) REFERENCES campaigns(id),
      UNIQUE(campaign_id, email),
      UNIQUE(campaign_id, phone)
    );`,

    `CREATE TABLE IF NOT EXISTS spin_events (
      id TEXT PRIMARY KEY,
      participant_id TEXT NOT NULL,
      request_id TEXT UNIQUE NOT NULL,
      result TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY(participant_id) REFERENCES participants(id)
    );`,

    `CREATE TABLE IF NOT EXISTS admin_actions (
      id TEXT PRIMARY KEY,
      participant_id TEXT NOT NULL,
      action TEXT NOT NULL,
      admin_chat_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY(participant_id) REFERENCES participants(id)
    );`,

    `CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      actor TEXT NOT NULL,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      metadata TEXT,
      created_at TEXT NOT NULL
    );`,

    `CREATE TABLE IF NOT EXISTS rate_limits (
      key TEXT PRIMARY KEY,
      count INTEGER NOT NULL,
      reset_at INTEGER NOT NULL
    );`
  ], "write");

  // Ensure default campaign exists
  const now = new Date().toISOString();
  await db.execute({
    sql: `INSERT INTO campaigns (id, name, max_participants, max_winners, status, created_at, updated_at)
          VALUES (?, ?, 50, 5, 'OPEN', ?, ?)
          ON CONFLICT(id) DO NOTHING;`,
    args: [CAMPAIGN_ID, "Vòng Quay May Mắn", now, now],
  });
}
