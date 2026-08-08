import { NextRequest, NextResponse } from "next/server";
import { initDb } from "@/lib/db";
import { SpinSchema } from "@/lib/security/validation";
import { checkRateLimit } from "@/lib/security/ratelimit";
import { processSpinTransaction, getGameStatus } from "@/lib/game/engine";
import { sendTelegramPendingWinnerAlert } from "@/lib/telegram/bot";

export async function POST(req: NextRequest) {
  try {
    await initDb();

    const clientIp = req.headers.get("x-forwarded-for") || "127.0.0.1";

    // 1. Rate limiting by IP
    const rl = await checkRateLimit(`spin:${clientIp}`, { max: 10, windowMs: 30000 });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Thao tác quá nhanh. Vui lòng thử lại sau giây lát." },
        { status: 429 }
      );
    }

    // 2. Parse request body & validate
    const body = await req.json();
    const parseResult = SpinSchema.safeParse(body);
    if (!parseResult.success) {
      return NextResponse.json(
        { error: parseResult.error.errors[0]?.message || "Thông tin không hợp lệ" },
        { status: 400 }
      );
    }

    const { participantId, requestId } = parseResult.data;

    // 3. Rate limit by participant ID
    const rlPart = await checkRateLimit(`spin_part:${participantId}`, { max: 5, windowMs: 60000 });
    if (!rlPart.allowed) {
      return NextResponse.json(
        { error: "Yêu cầu quay đang được xử lý. Vui lòng chờ..." },
        { status: 429 }
      );
    }

    // 4. Process spin transaction atomically on server
    const spinOutcome = await processSpinTransaction(participantId, requestId);

    // 5. If outcome is PENDING_REVIEW winner candidate, alert admin via Telegram
    if (spinOutcome.status === "PENDING_REVIEW") {
      const gameStatus = await getGameStatus();
      // Send telegram notification asynchronously without blocking user response
      sendTelegramPendingWinnerAlert({
        participantId,
        fullName: spinOutcome.participantName,
        email: spinOutcome.email,
        phone: spinOutcome.phone,
        createdAt: new Date().toISOString(),
        requestId,
        remainingSlots: gameStatus.remainingSlots,
      }).catch((err) => console.error("Telegram alert background error:", err));
    }

    return NextResponse.json({
      success: true,
      result: spinOutcome.result,
      status: spinOutcome.status,
      participantId,
    });
  } catch (err: any) {
    console.error("Spin API error:", err);
    return NextResponse.json(
      { error: err?.message || "Lỗi xử lý kết quả quay trên server" },
      { status: 400 }
    );
  }
}
