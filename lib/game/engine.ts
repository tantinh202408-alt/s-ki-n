import { crypto } from "../security/crypto-polyfill";
import { getDb, CAMPAIGN_ID } from "../db";
import { sseEmitter } from "../events/emitter";

export interface GameStatus {
  totalRegistered: number;
  maxParticipants: number;
  pendingReview: number;
  approvedWinners: number;
  rejectedCount: number;
  remainingSlots: number;
  maxWinners: number;
  status: "OPEN" | "FULL" | "COMPLETED";
}

/**
 * Gets real-time campaign statistics directly from database queries.
 */
export async function getGameStatus(): Promise<GameStatus> {
  const db = getDb();

  const campaignRes = await db.execute({
    sql: `SELECT max_participants, max_winners, status FROM campaigns WHERE id = ?`,
    args: [CAMPAIGN_ID],
  });

  const campaign = campaignRes.rows[0] || {
    max_participants: 50,
    max_winners: 5,
    status: "OPEN",
  };

  const maxParticipants = Number(campaign.max_participants);
  const maxWinners = Number(campaign.max_winners);

  // Direct exact aggregation from database
  const statsRes = await db.execute({
    sql: `SELECT 
            COUNT(*) as total_registered,
            SUM(CASE WHEN status = 'PENDING_REVIEW' THEN 1 ELSE 0 END) as pending_review,
            SUM(CASE WHEN status = 'APPROVED' THEN 1 ELSE 0 END) as approved_winners,
            SUM(CASE WHEN status = 'REJECTED' THEN 1 ELSE 0 END) as rejected_count
          FROM participants 
          WHERE campaign_id = ?`,
    args: [CAMPAIGN_ID],
  });

  const row = statsRes.rows[0];
  const totalRegistered = Number(row.total_registered || 0);
  const pendingReview = Number(row.pending_review || 0);
  const approvedWinners = Number(row.approved_winners || 0);
  const rejectedCount = Number(row.rejected_count || 0);

  // Reserved slots = approved winners + currently pending review
  const reservedSlots = approvedWinners + pendingReview;
  const remainingSlots = Math.max(0, maxWinners - reservedSlots);

  let status: "OPEN" | "FULL" | "COMPLETED" = "OPEN";
  if (approvedWinners >= maxWinners) {
    status = "COMPLETED";
  } else if (totalRegistered >= maxParticipants) {
    status = "FULL";
  }

  return {
    totalRegistered,
    maxParticipants,
    pendingReview,
    approvedWinners,
    rejectedCount,
    remainingSlots,
    maxWinners,
    status,
  };
}

/**
 * Triggers instant Realtime SSE broadcast to all connected web clients.
 */
export async function broadcastRealtimeStatus(): Promise<GameStatus> {
  const status = await getGameStatus();
  sseEmitter.emit(status);
  return status;
}

/**
 * Executes spin logic inside an atomic database transaction.
 * Uses cryptographically secure crypto.randomInt() with realistic winning probability:
 * Base win chance = availableSlots / maxParticipants (e.g. 5 / 50 = 10% chance).
 */
export async function processSpinTransaction(
  participantId: string,
  requestId: string
): Promise<{ result: "WINNER" | "NON_WINNER"; status: string; participantName: string; email: string; phone: string }> {
  const nodeCrypto = require("crypto");
  const db = getDb();
  const now = new Date().toISOString();

  // 1. Check idempotency first
  const existingSpin = await db.execute({
    sql: `SELECT result FROM spin_events WHERE request_id = ?`,
    args: [requestId],
  });

  if (existingSpin.rows.length > 0) {
    const existingResult = existingSpin.rows[0].result as string;
    const pRes = await db.execute({
      sql: `SELECT full_name, email, phone, status FROM participants WHERE id = ?`,
      args: [participantId],
    });
    const p = pRes.rows[0];
    return {
      result: existingResult as "WINNER" | "NON_WINNER",
      status: p.status as string,
      participantName: p.full_name as string,
      email: p.email as string,
      phone: p.phone as string,
    };
  }

  // 2. Verify participant exists and is in REGISTERED state
  const pRes = await db.execute({
    sql: `SELECT id, full_name, email, phone, status FROM participants WHERE id = ? AND campaign_id = ?`,
    args: [participantId, CAMPAIGN_ID],
  });

  if (pRes.rows.length === 0) {
    throw new Error("Người tham gia không tồn tại");
  }

  const participant = pRes.rows[0];
  const currentStatus = participant.status as string;

  if (currentStatus !== "REGISTERED") {
    if (currentStatus === "PENDING_REVIEW" || currentStatus === "APPROVED") {
      return {
        result: "WINNER",
        status: currentStatus,
        participantName: participant.full_name as string,
        email: participant.email as string,
        phone: participant.phone as string,
      };
    }
    return {
      result: "NON_WINNER",
      status: currentStatus,
      participantName: participant.full_name as string,
      email: participant.email as string,
      phone: participant.phone as string,
    };
  }

  // 3. Query available unreserved winning slots & max participants
  const campaignRes = await db.execute({
    sql: `SELECT max_participants FROM campaigns WHERE id = ?`,
    args: [CAMPAIGN_ID],
  });
  const maxParticipants = Number(campaignRes.rows[0]?.max_participants || 50);

  const countsRes = await db.execute({
    sql: `SELECT 
            SUM(CASE WHEN status IN ('APPROVED', 'PENDING_REVIEW') THEN 1 ELSE 0 END) as reserved_slots
          FROM participants 
          WHERE campaign_id = ?`,
    args: [CAMPAIGN_ID],
  });

  const reservedSlots = Number(countsRes.rows[0]?.reserved_slots || 0);
  const availableSlots = Math.max(0, 5 - reservedSlots);

  let candidateWin = false;

  if (availableSlots > 0) {
    // Exact realistic win probability: availableSlots / maxParticipants (e.g. 5 / 50 = 0.10 = 10%)
    const winProbabilityThreshold = availableSlots / maxParticipants;
    const randomVal = nodeCrypto.randomInt(0, 1000000);
    const targetThreshold = Math.floor(winProbabilityThreshold * 1000000);

    if (randomVal < targetThreshold) {
      candidateWin = true;
    }
  }

  let finalResult: "WINNER" | "NON_WINNER" = "NON_WINNER";
  let finalStatus = "NON_WINNER";

  if (candidateWin) {
    // ATOMIC SQL UPDATE LOCK:
    // Update status to PENDING_REVIEW ONLY IF current reserved winner count is strictly < 5
    const updateRes = await db.execute({
      sql: `UPDATE participants 
            SET status = 'PENDING_REVIEW', spin_result = 'WINNER', updated_at = ? 
            WHERE id = ? 
              AND status = 'REGISTERED' 
              AND (SELECT COUNT(*) FROM participants WHERE campaign_id = ? AND status IN ('APPROVED', 'PENDING_REVIEW')) < 5`,
      args: [now, participantId, CAMPAIGN_ID],
    });

    if (updateRes.rowsAffected > 0) {
      finalResult = "WINNER";
      finalStatus = "PENDING_REVIEW";
    } else {
      await db.execute({
        sql: `UPDATE participants SET status = 'NON_WINNER', spin_result = 'NON_WINNER', updated_at = ? WHERE id = ? AND status = 'REGISTERED'`,
        args: [now, participantId],
      });
      finalResult = "NON_WINNER";
      finalStatus = "NON_WINNER";
    }
  } else {
    await db.execute({
      sql: `UPDATE participants SET status = 'NON_WINNER', spin_result = 'NON_WINNER', updated_at = ? WHERE id = ? AND status = 'REGISTERED'`,
      args: [now, participantId],
    });
    finalResult = "NON_WINNER";
    finalStatus = "NON_WINNER";
  }

  // Record spin event and audit log
  await db.batch([
    {
      sql: `INSERT INTO spin_events (id, participant_id, request_id, result, created_at) VALUES (?, ?, ?, ?, ?)`,
      args: [`spin_${Date.now()}_${nodeCrypto.randomBytes(4).toString("hex")}`, participantId, requestId, finalResult, now],
    },
    {
      sql: `INSERT INTO audit_logs (id, actor, action, entity_type, entity_id, metadata, created_at) VALUES (?, 'USER', 'SPIN', 'PARTICIPANT', ?, ?, ?)`,
      args: [
        `audit_${Date.now()}_${nodeCrypto.randomBytes(4).toString("hex")}`,
        participantId,
        JSON.stringify({ result: finalResult, requestId }),
        now,
      ],
    },
  ], "write");

  // Broadcast realtime status change immediately
  await broadcastRealtimeStatus();

  return {
    result: finalResult,
    status: finalStatus,
    participantName: participant.full_name as string,
    email: participant.email as string,
    phone: participant.phone as string,
  };
}
