import { NextResponse } from "next/server";
import { initDb } from "@/lib/db";
import { getGameStatus } from "@/lib/game/engine";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await initDb();
    const status = await getGameStatus();
    return NextResponse.json(status);
  } catch (err) {
    console.error("GET /api/status error:", err);
    return NextResponse.json(
      { error: "Lỗi lấy dữ liệu trạng thái" },
      { status: 500 }
    );
  }
}
