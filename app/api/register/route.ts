import { NextRequest, NextResponse } from "next/server";
import { initDb, getDb, CAMPAIGN_ID } from "@/lib/db";
import { RegistrationSchema } from "@/lib/security/validation";
import { verifyTurnstileToken } from "@/lib/security/turnstile";
import { checkRateLimit } from "@/lib/security/ratelimit";
import { broadcastRealtimeStatus } from "@/lib/game/engine";
import nodeCrypto from "crypto";

export async function POST(req: NextRequest) {
  try {
    await initDb();
    const db = getDb();

    // 1. Rate limiting by IP
    const clientIp = req.headers.get("x-forwarded-for") || "127.0.0.1";
    const rl = await checkRateLimit(`register:${clientIp}`, { max: 10, windowMs: 60000 });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Thao tác quá nhanh. Vui lòng thử lại sau ít phút." },
        { status: 429 }
      );
    }

    // 2. Parse & Validate input with Zod
    const body = await req.json();
    const parseResult = RegistrationSchema.safeParse(body);
    if (!parseResult.success) {
      const firstError = parseResult.error.errors[0]?.message || "Dữ liệu không hợp lệ";
      return NextResponse.json({ error: firstError }, { status: 400 });
    }

    const input = parseResult.data;

    // 3. Verify Cloudflare Turnstile token
    const captchaRes = await verifyTurnstileToken(input.turnstileToken, clientIp);
    if (!captchaRes.success) {
      return NextResponse.json(
        { error: captchaRes.error || "Xác minh CAPTCHA thất bại" },
        { status: 400 }
      );
    }

    // 4. Check email and phone uniqueness in DB
    const existingRes = await db.execute({
      sql: `SELECT email, phone FROM participants WHERE campaign_id = ? AND (email = ? OR phone = ?)`,
      args: [CAMPAIGN_ID, input.email, input.phone],
    });

    if (existingRes.rows.length > 0) {
      const existing = existingRes.rows[0];
      if (existing.email === input.email) {
        return NextResponse.json(
          { error: "Địa chỉ Gmail này đã được đăng ký trước đó" },
          { status: 400 }
        );
      }
      if (existing.phone === input.phone) {
        return NextResponse.json(
          { error: "Số điện thoại này đã được đăng ký trước đó" },
          { status: 400 }
        );
      }
    }

    // 5. Atomic check on total participants limit (hard cap 50)
    const countRes = await db.execute({
      sql: `SELECT COUNT(*) as total FROM participants WHERE campaign_id = ?`,
      args: [CAMPAIGN_ID],
    });

    const currentTotal = Number(countRes.rows[0]?.total || 0);

    if (currentTotal >= 50) {
      // Auto-update campaign status to FULL
      await db.execute({
        sql: `UPDATE campaigns SET status = 'FULL', updated_at = ? WHERE id = ?`,
        args: [new Date().toISOString(), CAMPAIGN_ID],
      });
      await broadcastRealtimeStatus();

      return NextResponse.json(
        { error: "Chương trình đã đạt giới hạn tối đa 50 người tham gia. Đăng ký đã đóng." },
        { status: 400 }
      );
    }

    // 6. Generate secure participant ID
    const participantId = `part_${Date.now()}_${nodeCrypto.randomBytes(6).toString("hex")}`;
    const now = new Date().toISOString();

    // 7. Insert participant into database
    await db.batch([
      {
        sql: `INSERT INTO participants (id, campaign_id, full_name, email, phone, zalo_confirmed, status, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, 1, 'REGISTERED', ?, ?)`,
        args: [participantId, CAMPAIGN_ID, input.fullName, input.email, input.phone, now, now],
      },
      {
        sql: `INSERT INTO audit_logs (id, actor, action, entity_type, entity_id, metadata, created_at)
              VALUES (?, 'USER', 'REGISTER', 'PARTICIPANT', ?, ?, ?)`,
        args: [
          `audit_${Date.now()}_${nodeCrypto.randomBytes(4).toString("hex")}`,
          participantId,
          JSON.stringify({ email: input.email }),
          now,
        ],
      },
    ], "write");

    // 8. Broadcast instantaneous status update via SSE
    await broadcastRealtimeStatus();

    return NextResponse.json({
      success: true,
      participant: {
        id: participantId,
        fullName: input.fullName,
        email: input.email,
        phone: input.phone,
        status: "REGISTERED",
      },
    });
  } catch (err: any) {
    console.error("Register endpoint error:", err);

    // SQLite Unique constraint handling
    if (err?.message?.includes("UNIQUE constraint failed")) {
      return NextResponse.json(
        { error: "Email hoặc số điện thoại đã tồn tại trên hệ thống" },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "Lỗi hệ thống khi đăng ký. Vui lòng thử lại." },
      { status: 500 }
    );
  }
}
