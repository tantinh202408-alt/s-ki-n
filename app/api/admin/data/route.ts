import { NextRequest, NextResponse } from "next/server";
import { initDb, getDb, CAMPAIGN_ID } from "@/lib/db";
import { getGameStatus } from "@/lib/game/engine";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const adminCookie = req.cookies.get("admin_session")?.value;
    const expectedSecret = process.env.ADMIN_JWT_SECRET || "admin_logged_in_secret_token";

    if (!adminCookie || adminCookie !== expectedSecret) {
      return NextResponse.json({ error: "Chưa xác thực quyền Admin" }, { status: 401 });
    }

    await initDb();
    const db = getDb();
    const gameStatus = await getGameStatus();

    // Fetch all participants
    const pRes = await db.execute({
      sql: `SELECT id, full_name, email, phone, zalo_confirmed, status, spin_result, created_at, updated_at 
            FROM participants WHERE campaign_id = ? ORDER BY created_at DESC`,
      args: [CAMPAIGN_ID],
    });

    // Fetch audit logs
    const logsRes = await db.execute({
      sql: `SELECT id, actor, action, entity_type, entity_id, metadata, created_at 
            FROM audit_logs ORDER BY created_at DESC LIMIT 50`,
      args: [],
    });

    return NextResponse.json({
      status: gameStatus,
      participants: pRes.rows,
      auditLogs: logsRes.rows,
    });
  } catch (err) {
    console.error("Admin data route error:", err);
    return NextResponse.json({ error: "Lỗi tải dữ liệu Admin" }, { status: 500 });
  }
}
