import { NextRequest } from "next/server";
import { initDb } from "@/lib/db";
import { getGameStatus } from "@/lib/game/engine";
import { sseEmitter } from "@/lib/events/emitter";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  await initDb();

  const responseStream = new TransformStream();
  const writer = responseStream.writable.getWriter();
  const encoder = new TextEncoder();

  // Helper to send formatted SSE message
  const sendData = async (data: any) => {
    try {
      const payload = `data: ${JSON.stringify(data)}\n\n`;
      await writer.write(encoder.encode(payload));
    } catch (err) {
      // Client disconnected
    }
  };

  // Send immediate initial status upon connection
  getGameStatus().then((initialStatus) => {
    sendData(initialStatus);
  });

  // Subscribe to real-time status changes broadcast by the server
  const unsubscribe = sseEmitter.subscribe((data) => {
    sendData(data);
  });

  // Keep-alive heartbeat interval every 20 seconds
  const heartbeatInterval = setInterval(() => {
    writer.write(encoder.encode(": heartbeat\n\n")).catch(() => {});
  }, 20000);

  req.signal.addEventListener("abort", () => {
    clearInterval(heartbeatInterval);
    unsubscribe();
    writer.close().catch(() => {});
  });

  return new Response(responseStream.readable, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform, must-revalidate",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
