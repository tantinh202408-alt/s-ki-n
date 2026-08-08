import { NextRequest, NextResponse } from "next/server";
import { initDb, getDb, CAMPAIGN_ID } from "@/lib/db";
import { broadcastRealtimeStatus } from "@/lib/game/engine";
import { updateTelegramMessageStatus } from "@/lib/telegram/bot";
import { sendWinnerEmail } from "@/lib/email/resend";
import nodeCrypto from "crypto";

export async function POST(req: NextRequest) {
  try {
    await initDb();
    const db = getDb();

    // 1. Verify Telegram Webhook Secret Token Header if configured
    const webhookSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
    const headerSecret = req.headers.get("X-Telegram-Bot-Api-Secret-Token");

    if (webhookSecret && headerSecret && webhookSecret !== headerSecret) {
      return NextResponse.json({ error: "Invalid webhook secret token" }, { status: 403 });
    }

    const body = await req.json();

    const callbackQuery = body.callback_query;
    if (!callbackQuery) {
      return NextResponse.json({ ok: true });
    }

    const callbackData: string = callbackQuery.data || "";
    const callbackId: string = callbackQuery.id;
    const message = callbackQuery.message;

    // 2. STRICT TELEGRAM ADMIN USER ID VERIFICATION
    const fromUserId = callbackQuery.from?.id ? String(callbackQuery.from.id) : "";
    const adminChatId = process.env.TELEGRAM_ADMIN_CHAT_ID;
    const allowedChatIdsStr = process.env.TELEGRAM_ALLOWED_CHAT_IDS || "";
    const allowedChatIds = allowedChatIdsStr.split(",").map((id) => id.trim()).filter(Boolean);

    // Ensure only authorized Telegram Admin Chat ID can execute actions
    const isAuthorizedAdmin =
      (adminChatId && fromUserId === adminChatId) ||
      (allowedChatIds.length > 0 && allowedChatIds.includes(fromUserId));

    if (!isAuthorizedAdmin) {
      await answerCallbackQuery(callbackId, "🚫 Bạn không phải là Admin được ủy quyền để duyệt giải!");
      return NextResponse.json({ ok: true });
    }

    if (!callbackData.startsWith("approve_") && !callbackData.startsWith("reject_")) {
      return NextResponse.json({ ok: true });
    }

    const isApprove = callbackData.startsWith("approve_");
    const participantId = callbackData.replace(isApprove ? "approve_" : "reject_", "");
    const now = new Date().toISOString();

    // 3. Fetch current participant status
    const pRes = await db.execute({
      sql: `SELECT id, full_name, email, phone, status FROM participants WHERE id = ? AND campaign_id = ?`,
      args: [participantId, CAMPAIGN_ID],
    });

    if (pRes.rows.length === 0) {
      await answerCallbackQuery(callbackId, "❌ Người tham gia không tồn tại");
      return NextResponse.json({ ok: true });
    }

    const participant = pRes.rows[0];
    const currentStatus = participant.status as string;

    if (currentStatus !== "PENDING_REVIEW") {
      await answerCallbackQuery(callbackId, `⚠️ Participant đã ở trạng thái: ${currentStatus}`);
      return NextResponse.json({ ok: true });
    }

    if (isApprove) {
      // Double-check total approved winners limit (< 5)
      const countRes = await db.execute({
        sql: `SELECT COUNT(*) as total FROM participants WHERE campaign_id = ? AND status = 'APPROVED'`,
        args: [CAMPAIGN_ID],
      });
      const approvedCount = Number(countRes.rows[0]?.total || 0);

      if (approvedCount >= 5) {
        await answerCallbackQuery(callbackId, "❌ Đã đạt tối đa 5 giải thưởng được duyệt. Không thể duyệt thêm.");
        return NextResponse.json({ ok: true });
      }

      // Execute atomic APPROVE transaction
      await db.batch([
        {
          sql: `UPDATE participants SET status = 'APPROVED', updated_at = ? WHERE id = ? AND status = 'PENDING_REVIEW'`,
          args: [now, participantId],
        },
        {
          sql: `INSERT INTO admin_actions (id, participant_id, action, admin_chat_id, created_at) VALUES (?, ?, 'APPROVE', ?, ?)`,
          args: [`action_${Date.now()}_${nodeCrypto.randomBytes(4).toString("hex")}`, participantId, fromUserId, now],
        },
        {
          sql: `INSERT INTO audit_logs (id, actor, action, entity_type, entity_id, metadata, created_at) VALUES (?, 'TELEGRAM_ADMIN', 'APPROVE_WINNER', 'PARTICIPANT', ?, ?, ?)`,
          args: [`audit_${Date.now()}_${nodeCrypto.randomBytes(4).toString("hex")}`, participantId, JSON.stringify({ adminUserId: fromUserId }), now],
        },
      ], "write");

      // Send congratulations email
      sendWinnerEmail(participant.email as string, participant.full_name as string).catch(() => {});

      await answerCallbackQuery(callbackId, "✅ Đã phê duyệt trúng giải!");
      if (message) {
        await updateTelegramMessageStatus(message.chat.id, message.message_id, `✅ ĐÃ ĐƯỢC DUYỆT BỞI ADMIN (${participant.full_name})`);
      }
    } else {
      // Execute atomic REJECT transaction (Reclaims winning slot back to pool!)
      await db.batch([
        {
          sql: `UPDATE participants SET status = 'REJECTED', updated_at = ? WHERE id = ? AND status = 'PENDING_REVIEW'`,
          args: [now, participantId],
        },
        {
          sql: `INSERT INTO admin_actions (id, participant_id, action, admin_chat_id, created_at) VALUES (?, ?, 'REJECT', ?, ?)`,
          args: [`action_${Date.now()}_${nodeCrypto.randomBytes(4).toString("hex")}`, participantId, fromUserId, now],
        },
        {
          sql: `INSERT INTO audit_logs (id, actor, action, entity_type, entity_id, metadata, created_at) VALUES (?, 'TELEGRAM_ADMIN', 'REJECT_WINNER', 'PARTICIPANT', ?, ?, ?)`,
          args: [`audit_${Date.now()}_${nodeCrypto.randomBytes(4).toString("hex")}`, participantId, JSON.stringify({ adminUserId: fromUserId }), now],
        },
      ], "write");

      await answerCallbackQuery(callbackId, "❌ Đã từ chối & trả lại slot giải!");
      if (message) {
        await updateTelegramMessageStatus(message.chat.id, message.message_id, `❌ ĐÃ TỪ CHỐI & TRẢ SLOT (${participant.full_name})`);
      }
    }

    // Broadcast instant SSE status update
    await broadcastRealtimeStatus();

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Telegram webhook error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

async function answerCallbackQuery(callbackQueryId: string, text: string): Promise<void> {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  if (!botToken) return;
  try {
    await fetch(`https://api.telegram.org/bot${botToken}/answerCallbackQuery`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        callback_query_id: callbackQueryId,
        text,
        show_alert: true,
      }),
    });
  } catch (err) {
    console.error("Telegram answerCallbackQuery error:", err);
  }
}
