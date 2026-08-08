import { NextRequest, NextResponse } from "next/server";
import { initDb, getDb, CAMPAIGN_ID } from "@/lib/db";
import { broadcastRealtimeStatus } from "@/lib/game/engine";
import { sendWinnerEmail } from "@/lib/email/resend";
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
      sql: `SELECT id, full_name, email, status FROM participants WHERE id = ? AND campaign_id = ?`,
      args: [participantId, CAMPAIGN_ID],
    });

    if (pRes.rows.length === 0) {
      return NextResponse.json({ error: "Người tham gia không tồn tại" }, { status: 404 });
    }

    const p = pRes.rows[0];
    if (p.status !== "PENDING_REVIEW") {
      return NextResponse.json({ error: `Người tham gia đang ở trạng thái ${p.status}` }, { status: 400 });
    }

    // Check count of approved winners
    const countRes = await db.execute({
      sql: `SELECT COUNT(*) as total FROM participants WHERE campaign_id = ? AND status = 'APPROVED'`,
      args: [CAMPAIGN_ID],
    });

    if (Number(countRes.rows[0]?.total || 0) >= 5) {
      return NextResponse.json({ error: "Đã đạt tối đa 5 giải thưởng được phê duyệt." }, { status: 400 });
    }

    await db.batch([
      {
        sql: `UPDATE participants SET status = 'APPROVED', updated_at = ? WHERE id = ? AND status = 'PENDING_REVIEW'`,
        args: [now, participantId],
      },
      {
        sql: `INSERT INTO admin_actions (id, participant_id, action, admin_chat_id, created_at) VALUES (?, ?, 'APPROVE', 'WEB_DASHBOARD', ?)`,
        args: [`action_${Date.now()}_${nodeCrypto.randomBytes(4).toString("hex")}`, participantId, now],
      },
      {
        sql: `INSERT INTO audit_logs (id, actor, action, entity_type, entity_id, metadata, created_at) VALUES (?, 'WEB_ADMIN', 'APPROVE_WINNER', 'PARTICIPANT', ?, ?, ?)`,
        args: [`audit_${Date.now()}_${nodeCrypto.randomBytes(4).toString("hex")}`, participantId, JSON.stringify({ source: "Dashboard" }), now],
      },
    ], "write");

    sendWinnerEmail(p.email as string, p.full_name as string).catch(() => {});
    await broadcastRealtimeStatus();

    return NextResponse.json({ success: true, message: "Đã phê duyệt người trúng giải thành công!" });
  } catch (err: any) {
    console.error("Admin approve error:", err);
    return NextResponse.json({ error: "Lỗi phê duyệt giải thưởng" }, { status: 500 });
  }
}
