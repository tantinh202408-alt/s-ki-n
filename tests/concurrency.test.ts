import { describe, it, expect, beforeEach } from "vitest";
import { initDb, getDb, CAMPAIGN_ID } from "@/lib/db";
import { processSpinTransaction, getGameStatus } from "@/lib/game/engine";

describe("Concurrency & Hard Limits Race Condition Tests", () => {
  beforeEach(async () => {
    // Reset database state for clean test run
    process.env.TURSO_DATABASE_URL = "file:local_test.db";
    const db = getDb();
    await initDb();

    // Wipe tables
    await db.execute("DELETE FROM spin_events;");
    await db.execute("DELETE FROM admin_actions;");
    await db.execute("DELETE FROM audit_logs;");
    await db.execute("DELETE FROM participants;");
    await db.execute("DELETE FROM rate_limits;");

    // Re-insert fresh campaign
    const now = new Date().toISOString();
    await db.execute({
      sql: `INSERT INTO campaigns (id, name, max_participants, max_winners, status, created_at, updated_at)
            VALUES (?, 'Test Campaign', 50, 5, 'OPEN', ?, ?)
            ON CONFLICT(id) DO UPDATE SET status = 'OPEN', updated_at = ?`,
      args: [CAMPAIGN_ID, now, now, now],
    });
  });

  it("should strictly enforce MAX 50 participants limit", async () => {
    const db = getDb();
    const now = new Date().toISOString();

    // Insert 50 participants
    const batchStatements = [];
    for (let i = 1; i <= 50; i++) {
      batchStatements.push({
        sql: `INSERT INTO participants (id, campaign_id, full_name, email, phone, zalo_confirmed, status, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, 1, 'REGISTERED', ?, ?)`,
        args: [
          `part_${i}`,
          CAMPAIGN_ID,
          `User ${i}`,
          `user${i}@gmail.com`,
          `091234${1000 + i}`,
          now,
          now,
        ],
      });
    }
    await db.batch(batchStatements, "write");

    const status = await getGameStatus();
    expect(status.totalRegistered).toBe(50);
    expect(status.status).toBe("FULL");
  });

  it("should NEVER allow more than 5 winner candidates under 50 simultaneous concurrent spins", async () => {
    const db = getDb();
    const now = new Date().toISOString();

    // Register 50 participants
    const batchStatements = [];
    for (let i = 1; i <= 50; i++) {
      batchStatements.push({
        sql: `INSERT INTO participants (id, campaign_id, full_name, email, phone, zalo_confirmed, status, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, 1, 'REGISTERED', ?, ?)`,
        args: [
          `part_spin_${i}`,
          CAMPAIGN_ID,
          `Spin User ${i}`,
          `spinuser${i}@gmail.com`,
          `098765${1000 + i}`,
          now,
          now,
        ],
      });
    }
    await db.batch(batchStatements, "write");

    // Execute 50 concurrent spin requests simultaneously via Promise.all
    const spinPromises = [];
    for (let i = 1; i <= 50; i++) {
      spinPromises.push(
        processSpinTransaction(`part_spin_${i}`, `req_concurrency_${i}`)
      );
    }

    const results = await Promise.all(spinPromises);

    // Verify system invariant: Winners <= 5
    const winnersCount = results.filter((r) => r.result === "WINNER").length;
    const nonWinnersCount = results.filter((r) => r.result === "NON_WINNER").length;

    expect(winnersCount).toBeLessThanOrEqual(5);
    expect(nonWinnersCount).toBeGreaterThanOrEqual(45);
    expect(winnersCount + nonWinnersCount).toBe(50);

    const finalStatus = await getGameStatus();
    expect(finalStatus.pendingReview).toBeLessThanOrEqual(5);
    expect(finalStatus.remainingSlots).toBeGreaterThanOrEqual(0);
  });

  it("should ensure idempotency on double spin request retry", async () => {
    const db = getDb();
    const now = new Date().toISOString();

    await db.execute({
      sql: `INSERT INTO participants (id, campaign_id, full_name, email, phone, zalo_confirmed, status, created_at, updated_at)
            VALUES ('part_idemp', ?, 'Idempotent User', 'idemp@gmail.com', '0911111111', 1, 'REGISTERED', ?, ?)`,
      args: [CAMPAIGN_ID, now, now],
    });

    const spin1 = await processSpinTransaction("part_idemp", "same_request_id_123");
    const spin2 = await processSpinTransaction("part_idemp", "same_request_id_123");

    expect(spin1.result).toBe(spin2.result);
    expect(spin1.status).toBe(spin2.status);
  });

  it("should return winner slot back to pool when admin REJECTS candidate", async () => {
    const db = getDb();
    const now = new Date().toISOString();

    // Insert participant in PENDING_REVIEW
    await db.execute({
      sql: `INSERT INTO participants (id, campaign_id, full_name, email, phone, zalo_confirmed, status, created_at, updated_at)
            VALUES ('part_reject_test', ?, 'Test Winner', 'winner@gmail.com', '0922222222', 1, 'PENDING_REVIEW', ?, ?)`,
      args: [CAMPAIGN_ID, now, now],
    });

    const initialStatus = await getGameStatus();
    expect(initialStatus.pendingReview).toBe(1);
    expect(initialStatus.remainingSlots).toBe(4); // 5 - 1

    // Simulate Admin REJECT
    await db.execute({
      sql: `UPDATE participants SET status = 'REJECTED', updated_at = ? WHERE id = 'part_reject_test'`,
      args: [now],
    });

    const updatedStatus = await getGameStatus();
    expect(updatedStatus.pendingReview).toBe(0);
    expect(updatedStatus.rejectedCount).toBe(1);
    expect(updatedStatus.remainingSlots).toBe(5); // Released back to 5!
  });
});
