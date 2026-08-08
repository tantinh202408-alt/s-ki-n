import { NextRequest, NextResponse } from "next/server";
import { initDb, getDb, CAMPAIGN_ID } from "@/lib/db";
import { broadcastRealtimeStatus } from "@/lib/game/engine";
import nodeCrypto from "crypto";

export async function POST(req: NextRequest) {
  try {
    const adminCookie = req.cookies.get("admin_session")?.value;
    const expectedSecret = process.env.ADMIN_JWT_SECRET || "admin_logged_in_secret_token";

    if (!adminCookie || adminCookie !== expectedSecret) {
      return NextResponse.json({ error: "Chưa xác thực quyền Admin" }, { status: 401 });
    }

    const { participantId } = await req.json();
    if (!participantId) {
      return NextResponse.json({ error: "Thiếu participantId" }, { status: 400 });
    }

    await initDb();
    const db = getDb();
    const now = new Date().toISOString();

    const pRes = await db.execute({
      sql: `SELECT id, full_name, status FROM participants WHERE id = ? AND campaign_id = ?`,
      args: [participantId, CAMPAIGN_ID],
    });

    if (pRes.rows.length === 0) {
      return NextResponse.json({ error: "Người tham gia không tồn tại" }, { status: 404 });
    }

    const p = pRes.rows[0];
    if (p.status !== "PENDING_REVIEW") {
      return NextResponse.json({ error: `Người tham gia đang ở trạng thái ${p.status}` }, { status: 400 });
    }

    // Reject and reclaim slot back to available pool
    await db.batch([
      {
        sql: `UPDATE participants SET status = 'REJECTED', updated_at = ? WHERE id = ? AND status = 'PENDING_REVIEW'`,
        args: [now, participantId],
      },
      {
        sql: `INSERT INTO admin_actions (id, participant_id, action, admin_chat_id, created_at) VALUES (?, ?, 'REJECT', 'WEB_DASHBOARD', ?)`,
        args: [`action_${Date.now()}_${nodeCrypto.randomBytes(4).toString("hex")}`, participantId, now],
      },
      {
        sql: `INSERT INTO audit_logs (id, actor, action, entity_type, entity_id, metadata, created_at) VALUES (?, 'WEB_ADMIN', 'REJECT_WINNER', 'PARTICIPANT', ?, ?, ?)`,
        args: [`audit_${Date.now()}_${nodeCrypto.randomBytes(4).toString("hex")}`, participantId, JSON.stringify({ source: "Dashboard" }), now],
      },
    ], "write");

    await broadcastRealtimeStatus();

    return NextResponse.json({ success: true, message: "Đã từ chối và giải phóng suất giải thành công!" });
  } catch (err: any) {
    console.error("Admin reject error:", err);
    return NextResponse.json({ error: "Lỗi từ chối giải thưởng" }, { status: 500 });
  }
}
