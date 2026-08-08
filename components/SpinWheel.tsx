"use client";

import { useEffect, useRef, useState } from "react";
import confetti from "canvas-confetti";
import { Sparkles, Trophy, Frown, Clock, Crown, Zap } from "lucide-react";
import { ParticipantData } from "./RegistrationForm";

interface SpinWheelProps {
  participant: ParticipantData | null;
  onSpinComplete?: (result: "WINNER" | "NON_WINNER", status: string) => void;
  disabled?: boolean;
}

const SEGMENTS = [
  { label: "🎁 GIẢI THƯỜNG 1", isWin: true, color: "#d97706", textColor: "#ffffff" },
  { label: "🍀 MAY MẮN SAU", isWin: false, color: "#0f172a", textColor: "#cbd5e1" },
  { label: "🎁 GIẢI THƯỜNG 2", isWin: true, color: "#b45309", textColor: "#ffffff" },
  { label: "🌟 CẢM ƠN BẠN", isWin: false, color: "#1e1b4b", textColor: "#cbd5e1" },
  { label: "🎁 GIẢI THƯỜNG 3", isWin: true, color: "#d97706", textColor: "#ffffff" },
  { label: "🍀 THÊM LẦN SAU", isWin: false, color: "#0f172a", textColor: "#cbd5e1" },
  { label: "🎁 GIẢI THƯỜNG 4", isWin: true, color: "#b45309", textColor: "#ffffff" },
  { label: "🌟 CẢM ƠN BẠN", isWin: false, color: "#1e1b4b", textColor: "#cbd5e1" },
];

export default function SpinWheel({ participant, onSpinComplete, disabled }: SpinWheelProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [rotationAngle, setRotationAngle] = useState(0);
  const [resultModal, setResultModal] = useState<{
    open: boolean;
    result: "WINNER" | "NON_WINNER" | null;
    status: string | null;
  }>({ open: false, result: null, status: null });

  const [spinError, setSpinError] = useState<string | null>(null);

  // Draw high-resolution luxury Wheel on Canvas
  const drawWheel = (angle: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const centerX = width / 2;
    const centerY = height / 2;
    const radius = Math.min(centerX, centerY) - 14;
    const numSegments = SEGMENTS.length;
    const sliceAngle = (2 * Math.PI) / numSegments;

    ctx.clearRect(0, 0, width, height);

    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate((angle * Math.PI) / 180);

    // Draw Slices with gradient fill
    for (let i = 0; i < numSegments; i++) {
      const seg = SEGMENTS[i];
      const startAngle = i * sliceAngle;
      const endAngle = (i + 1) * sliceAngle;

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, radius, startAngle, endAngle);
      ctx.closePath();

      // Create radial gradient for slices
      const grad = ctx.createRadialGradient(0, 0, 10, 0, 0, radius);
      if (seg.isWin) {
        grad.addColorStop(0, "#fbbf24");
        grad.addColorStop(0.5, "#d97706");
        grad.addColorStop(1, "#78350f");
      } else {
        grad.addColorStop(0, "#1e293b");
        grad.addColorStop(1, seg.color);
      }

      ctx.fillStyle = grad;
      ctx.fill();

      // Slice Divider Line (Gold)
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "#fef08a";
      ctx.stroke();

      // Text Label
      ctx.save();
      ctx.rotate(startAngle + sliceAngle / 2);
      ctx.textAlign = "right";
      ctx.fillStyle = seg.textColor;
      ctx.font = "bold 13px system-ui, -apple-system";
      ctx.shadowColor = "rgba(0, 0, 0, 0.9)";
      ctx.shadowBlur = 6;
      ctx.fillText(seg.label, radius - 18, 5);
      ctx.restore();
    }

    // Outer Rim (Metallic Gold ring)
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, 2 * Math.PI);
    ctx.lineWidth = 8;
    const rimGrad = ctx.createLinearGradient(-radius, -radius, radius, radius);
    rimGrad.addColorStop(0, "#fef08a");
    rimGrad.addColorStop(0.5, "#f59e0b");
    rimGrad.addColorStop(1, "#92400e");
    ctx.strokeStyle = rimGrad;
    ctx.stroke();

    // Center Gold Hub
    ctx.beginPath();
    ctx.arc(0, 0, 32, 0, 2 * Math.PI);
    const hubGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, 32);
    hubGrad.addColorStop(0, "#fffbeb");
    hubGrad.addColorStop(0.6, "#f59e0b");
    hubGrad.addColorStop(1, "#b45309");
    ctx.fillStyle = hubGrad;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();

    // Inner Hub Crown Ring
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, 2 * Math.PI);
    ctx.fillStyle = "#78350f";
    ctx.fill();

    ctx.restore();
  };

  useEffect(() => {
    drawWheel(rotationAngle);
  }, [rotationAngle]);

  const handleSpinClick = async () => {
    if (!participant || spinning || disabled) return;

    setSpinError(null);
    setSpinning(true);

    const requestId = `spin_req_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    try {
      const res = await fetch("/api/spin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          participantId: participant.id,
          requestId,
        }),
      });

      const data = await res.json();

      if (!res.ok || data.error) {
        setSpinError(data.error || "Không thể thực hiện lượt quay");
        setSpinning(false);
        return;
      }

      const serverResult: "WINNER" | "NON_WINNER" = data.result;
      const serverStatus: string = data.status;

      const winSegmentsIndexes = SEGMENTS.map((s, idx) => (s.isWin ? idx : -1)).filter((i) => i !== -1);
      const loseSegmentsIndexes = SEGMENTS.map((s, idx) => (!s.isWin ? idx : -1)).filter((i) => i !== -1);

      const targetSegmentIdx =
        serverResult === "WINNER"
          ? winSegmentsIndexes[Math.floor(Math.random() * winSegmentsIndexes.length)]
          : loseSegmentsIndexes[Math.floor(Math.random() * loseSegmentsIndexes.length)];

      const sliceDeg = 360 / SEGMENTS.length;
      const targetDeg = 360 - (targetSegmentIdx * sliceDeg + sliceDeg / 2);
      const totalRounds = 6;
      const finalAngle = rotationAngle + totalRounds * 360 + (targetDeg - (rotationAngle % 360));

      const startTime = performance.now();
      const startAngle = rotationAngle;
      const duration = 4500;

      const animate = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / duration);
        const easeOut = 1 - Math.pow(1 - progress, 3);
        const currentAngle = startAngle + (finalAngle - startAngle) * easeOut;

        setRotationAngle(currentAngle);

        if (progress < 1) {
          requestAnimationFrame(animate);
        } else {
          setSpinning(false);

          if (serverResult === "WINNER") {
            confetti({
              particleCount: 150,
              spread: 90,
              origin: { y: 0.55 },
              colors: ["#f59e0b", "#fef08a", "#6366f1", "#10b981"],
            });
          }

          setResultModal({
            open: true,
            result: serverResult,
            status: serverStatus,
          });

          if (onSpinComplete) {
            onSpinComplete(serverResult, serverStatus);
          }
        }
      };

      requestAnimationFrame(animate);
    } catch (err) {
      console.error("Spin error:", err);
      setSpinError("Lỗi kết nối máy chủ khi quay");
      setSpinning(false);
    }
  };

  return (
    <div className="w-full flex flex-col items-center justify-center space-y-5 sm:space-y-6">
      {/* Outer Glowing LED Light Ring */}
      <div className="relative flex flex-col items-center max-w-full overflow-hidden p-3">
        {/* Neon Indicator Arrow */}
        <div className="z-20 -mb-5 w-8 h-11 bg-gradient-to-b from-amber-300 via-amber-400 to-amber-600 [clip-path:polygon(50%_100%,0%_0%,100%_0%)] drop-shadow-[0_4px_15px_rgba(245,158,11,0.9)] animate-pulse" />

        {/* LED Bulbs Rim Outer Circle */}
        <div className="relative p-3.5 sm:p-4 rounded-full bg-gradient-to-b from-slate-900 via-slate-950 to-black border-4 border-amber-500/60 shadow-[0_0_60px_rgba(245,158,11,0.3)]">
          {/* LED dots around rim */}
          <div className="absolute inset-1 rounded-full border border-amber-400/20 pointer-events-none" />

          <canvas
            ref={canvasRef}
            width={360}
            height={360}
            className="w-[270px] h-[270px] xs:w-[310px] xs:h-[310px] sm:w-[360px] sm:h-[360px] rounded-full touch-none"
          />

          {/* Center Crown Icon overlay */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none text-amber-300 drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
            <Crown className="w-6 h-6 animate-pulse" />
          </div>
        </div>
      </div>

      {spinError && (
        <p className="text-rose-400 text-xs sm:text-sm font-medium bg-rose-950/90 px-4 py-2 rounded-xl border border-rose-800 text-center max-w-full shadow-lg">
          {spinError}
        </p>
      )}

      {/* Shimmer Gold Spin Button */}
      <div className="w-full max-w-md space-y-2">
        <button
          onClick={handleSpinClick}
          disabled={!participant || spinning || disabled}
          className="w-full py-4 px-6 rounded-2xl gold-button-luxury text-base sm:text-lg flex items-center justify-center gap-3"
        >
          {spinning ? (
            <>
              <span className="w-5 h-5 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
              <span>SERVER GENERATING OUTCOME...</span>
            </>
          ) : (
            <>
              <Zap className="w-6 h-6 fill-black" />
              <span>QUAY MAY MẮN NGAY</span>
              <Sparkles className="w-5 h-5" />
            </>
          )}
        </button>

        {!participant && (
          <p className="text-center text-[11px] sm:text-xs text-amber-300/80 font-medium">
            * Vui lòng hoàn thành form đăng ký phía dưới để mở khóa lượt quay.
          </p>
        )}
      </div>

      {/* Result Modal */}
      {resultModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-lg">
          <div className="w-full max-w-sm sm:max-w-md p-6 sm:p-8 rounded-3xl glass-panel-gold text-center space-y-5 animate-in zoom-in-95">
            {resultModal.result === "WINNER" ? (
              <>
                <div className="w-16 h-16 mx-auto rounded-full bg-emerald-500/20 border-2 border-emerald-400/60 flex items-center justify-center text-emerald-400 shadow-[0_0_30px_rgba(16,185,129,0.4)]">
                  <Trophy className="w-10 h-10 animate-bounce text-emerald-400" />
                </div>
                <h3 className="text-2xl font-black gold-shine-text">
                  🎉 CHÚC MỪNG TRÚNG GIẢI!
                </h3>
                <div className="p-4 rounded-2xl bg-amber-500/15 border border-amber-500/40 text-amber-200 text-xs sm:text-sm space-y-2">
                  <p className="font-bold flex items-center justify-center gap-1.5 text-amber-300">
                    <Clock className="w-4 h-4 text-amber-400" />
                    PENDING_REVIEW (Đang chờ admin duyệt)
                  </p>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Kết quả đã được khóa an toàn trên Server. Ban Tổ Chức sẽ kiểm tra thông tin và thông báo trực tiếp qua Zalo & Email Gmail.
                  </p>
                </div>
              </>
            ) : (
              <>
                <div className="w-16 h-16 mx-auto rounded-full bg-indigo-500/20 border-2 border-indigo-400/60 flex items-center justify-center text-indigo-400 shadow-[0_0_30px_rgba(99,102,241,0.3)]">
                  <Frown className="w-10 h-10 text-indigo-400" />
                </div>
                <h3 className="text-2xl font-extrabold text-white">CẢM ƠN BẠN ĐÃ THAM GIA!</h3>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  Rất tiếc lượt quay này chưa trúng giải. Cảm ơn bạn đã tham gia chương trình Vòng Quay May Mắn!
                </p>
              </>
            )}

            <button
              onClick={() => setResultModal({ open: false, result: null, status: null })}
              className="w-full py-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm transition-all"
            >
              Đóng thông báo
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
