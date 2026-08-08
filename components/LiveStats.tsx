"use client";

import { useEffect, useState } from "react";
import { Users, Trophy, Clock, Sparkles, Activity } from "lucide-react";

export interface GameStatusData {
  totalRegistered: number;
  maxParticipants: number;
  pendingReview: number;
  approvedWinners: number;
  rejectedCount: number;
  remainingSlots: number;
  maxWinners: number;
  status: "OPEN" | "FULL" | "COMPLETED";
}

interface LiveStatsProps {
  initialStatus?: GameStatusData;
}

export default function LiveStats({ initialStatus }: LiveStatsProps) {
  const [status, setStatus] = useState<GameStatusData>(
    initialStatus || {
      totalRegistered: 0,
      maxParticipants: 50,
      pendingReview: 0,
      approvedWinners: 0,
      rejectedCount: 0,
      remainingSlots: 5,
      maxWinners: 5,
      status: "OPEN",
    }
  );

  const [isConnected, setIsConnected] = useState<boolean>(false);

  useEffect(() => {
    fetch("/api/status")
      .then((res) => res.json())
      .then((data) => {
        if (data && typeof data.totalRegistered === "number") {
          setStatus(data);
        }
      })
      .catch(() => {});

    const eventSource = new EventSource("/api/status/stream");

    eventSource.onopen = () => {
      setIsConnected(true);
    };

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data && typeof data.totalRegistered === "number") {
          setStatus(data);
        }
      } catch (err) {
        console.error("SSE parse error:", err);
      }
    };

    eventSource.onerror = () => {
      setIsConnected(false);
    };

    return () => {
      eventSource.close();
    };
  }, []);

  const getStatusBadge = () => {
    switch (status.status) {
      case "OPEN":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/40 shadow-[0_0_15px_rgba(16,185,129,0.2)]">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            VÒNG QUAY ĐANG MỞ
          </span>
        );
      case "FULL":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/15 text-amber-400 border border-amber-500/40 shadow-[0_0_15px_rgba(245,158,11,0.2)]">
            ĐÃ ĐỦ 50 NGƯỜI THAM GIA
          </span>
        );
      case "COMPLETED":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-500/15 text-rose-400 border border-rose-500/40 shadow-[0_0_15px_rgba(244,63,94,0.2)]">
            CHƯƠNG TRÌNH KẾT THÚC
          </span>
        );
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto space-y-3.5 sm:space-y-4">
      {/* Top Banner Status Pill */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl glass-panel text-xs text-slate-300">
        <div className="flex items-center gap-2.5">
          <Activity className="w-4 h-4 text-amber-400 animate-pulse" />
          <span className="font-bold text-white tracking-wide">SERVER REALTIME STATUS</span>
          {isConnected ? (
            <span className="text-emerald-400 text-[10px] font-extrabold bg-emerald-950/80 px-2.5 py-0.5 rounded-full border border-emerald-700/60 shadow-[0_0_10px_rgba(16,185,129,0.3)]">
              ● Live SSE Connected
            </span>
          ) : (
            <span className="text-amber-400 text-[10px] font-extrabold bg-amber-950/80 px-2.5 py-0.5 rounded-full border border-amber-700/60">
              ⚡ Polling Backup
            </span>
          )}
        </div>
        <div>{getStatusBadge()}</div>
      </div>

      {/* 2x2 Grid on Mobile, 4x1 on Desktop */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        {/* Total Registered */}
        <div className="relative overflow-hidden p-4 rounded-2xl glass-panel flex flex-col justify-between border-t-2 border-t-indigo-500 group hover:border-t-indigo-400 transition-all">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-1">
            <span>ĐÃ ĐĂNG KÝ</span>
            <Users className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-2xl sm:text-4xl font-black text-white tracking-tight">
            {status.totalRegistered}{" "}
            <span className="text-xs sm:text-sm font-normal text-slate-400">/ 50</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1 truncate">
            {status.maxParticipants - status.totalRegistered > 0
              ? `Còn ${status.maxParticipants - status.totalRegistered} lượt đăng ký`
              : "Đã hết lượt đăng ký"}
          </p>
        </div>

        {/* Approved Winners */}
        <div className="relative overflow-hidden p-4 rounded-2xl glass-panel flex flex-col justify-between border-t-2 border-t-emerald-500 group hover:border-t-emerald-400 transition-all">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-1">
            <span>ĐÃ TRAO GIẢI</span>
            <Trophy className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl sm:text-4xl font-black text-emerald-400 tracking-tight drop-shadow-[0_0_12px_rgba(16,185,129,0.3)]">
            {status.approvedWinners}{" "}
            <span className="text-xs sm:text-sm font-normal text-slate-400">/ 5</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1 truncate">Admin đã phê duyệt</p>
        </div>

        {/* Pending Review */}
        <div className="relative overflow-hidden p-4 rounded-2xl glass-panel flex flex-col justify-between border-t-2 border-t-amber-500 group hover:border-t-amber-400 transition-all">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold mb-1">
            <span>CHỜ AD DUYỆT</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl sm:text-4xl font-black text-amber-400 tracking-tight drop-shadow-[0_0_12px_rgba(245,158,11,0.3)]">
            {status.pendingReview}
          </div>
          <p className="text-[11px] text-slate-400 mt-1 truncate">Đang giữ slot chờ xác minh</p>
        </div>

        {/* Remaining Slots */}
        <div className="relative overflow-hidden p-4 rounded-2xl glass-panel-gold flex flex-col justify-between border-t-2 border-t-amber-400 group hover:border-t-amber-300 transition-all">
          <div className="flex items-center justify-between text-amber-300 text-xs font-semibold mb-1">
            <span>GIẢI CÒN LẠI</span>
            <Sparkles className="w-4 h-4 text-amber-300 animate-spin" />
          </div>
          <div className="text-2xl sm:text-4xl font-black gold-shine-text tracking-tight">
            {status.remainingSlots}{" "}
            <span className="text-xs sm:text-sm font-normal text-amber-200/70">suất</span>
          </div>
          <p className="text-[11px] text-amber-200/70 mt-1 truncate">Chưa bị giữ hoặc trao</p>
        </div>
      </div>
    </div>
  );
}
