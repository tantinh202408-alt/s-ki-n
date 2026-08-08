"use client";

import { useState } from "react";
import LiveStats from "@/components/LiveStats";
import RegistrationForm, { ParticipantData } from "@/components/RegistrationForm";
import SpinWheel from "@/components/SpinWheel";
import { Sparkles, Shield, Gift, ExternalLink, Award, CheckCircle2, Globe, Crown, ShieldCheck, MessageCircle, Lock, Cpu } from "lucide-react";

export default function HomePage() {
  const [currentParticipant, setCurrentParticipant] = useState<ParticipantData | null>(null);

  const handleRegisterSuccess = (participant: ParticipantData) => {
    setCurrentParticipant(participant);
  };

  return (
    <main className="relative z-10 min-h-screen pb-16 px-3 sm:px-6 space-y-8 sm:space-y-12 max-w-6xl mx-auto pt-6 sm:pt-10">
      {/* Hero Header Section */}
      <header className="text-center space-y-4 sm:space-y-5">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-black bg-gradient-to-r from-amber-500/20 via-amber-400/10 to-indigo-500/20 text-amber-300 border border-amber-500/40 shadow-[0_0_20px_rgba(245,158,11,0.2)]">
          <Crown className="w-4 h-4 text-amber-400 animate-pulse" />
          <span>CHƯƠNG TRÌNH TRI ÂN CHÍNH THỨC — GIỚI HẠN 50 NGƯỜI / 5 GIẢI</span>
        </div>

        <h1 className="text-4xl sm:text-6xl md:text-7xl font-black tracking-tight text-white leading-none">
          VÒNG QUAY <span className="gold-shine-text">MAY MẮN</span>
        </h1>

        <p className="max-w-2xl mx-auto text-slate-300 text-xs sm:text-sm md:text-base leading-relaxed px-2">
          Hệ thống quay thưởng minh bạch, bảo mật tuyệt đối với thuật toán Server Random & Quy trình phê duyệt giải thưởng nghiêm ngặt.
        </p>

        {/* CTA Buttons Row */}
        <div className="pt-2 px-2 flex flex-wrap items-center justify-center gap-3.5">
          <a
            href="https://sangdev.online/"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-2xl gold-button-luxury text-xs sm:text-sm active:scale-95 font-extrabold transition-transform"
          >
            <Globe className="w-4.5 h-4.5" />
            TRANG WEB CHÍNH THỨC (SANGDEV.ONLINE) <ExternalLink className="w-4 h-4" />
          </a>

          <a
            href="https://zalo.me/g/ocwdspdydwcdkg3znna0"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white font-bold text-xs sm:text-sm shadow-xl shadow-indigo-600/30 border border-indigo-400/30 transition-all active:scale-95"
          >
            💬 Nhóm Zalo Thông Báo Kết Quả <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </header>

      {/* Realtime Counter Bar */}
      <section>
        <LiveStats />
      </section>

      {/* Main Interactive Layout Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 items-start pt-2">
        {/* Left Column: Spin Wheel Card */}
        <div className="space-y-6">
          <div className="p-5 sm:p-8 rounded-3xl glass-panel text-center space-y-6 relative overflow-hidden">
            {/* Top Glow Line */}
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-amber-400 to-transparent" />

            <h2 className="text-xl font-extrabold text-white flex items-center justify-center gap-2.5">
              <Gift className="w-6 h-6 text-amber-400" />
              Khu Vực Vòng Quay May Mắn
            </h2>

            {currentParticipant ? (
              <div className="p-4 rounded-2xl bg-emerald-950/70 border border-emerald-500/50 text-emerald-300 text-xs sm:text-sm space-y-1 shadow-[0_0_20px_rgba(16,185,129,0.15)]">
                <p className="font-bold flex items-center justify-center gap-1.5">
                  <CheckCircle2 className="w-4.5 h-4.5 text-emerald-400 shrink-0" />
                  Đã xác thực lượt quay: {currentParticipant.fullName}
                </p>
                <p className="text-xs text-slate-300">
                  Email: {currentParticipant.email} | SĐT: {currentParticipant.phone}
                </p>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-700/80 text-amber-300/90 text-xs leading-relaxed">
                ⚠️ Bạn chưa điền form đăng ký. Hãy điền thông tin ở form bên cạnh để mở khóa lượt quay.
              </div>
            )}

            <SpinWheel participant={currentParticipant} />
          </div>
        </div>

        {/* Right Column: Registration Form Card */}
        <div>
          {currentParticipant ? (
            <div className="p-6 sm:p-8 rounded-3xl glass-panel-gold text-center space-y-6">
              <Award className="w-16 h-16 text-amber-400 mx-auto animate-bounce" />
              <h3 className="text-2xl font-black text-white">Đăng Ký Thành Công!</h3>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Thông tin người tham gia <strong>{currentParticipant.fullName}</strong> đã được ghi nhận an toàn trên cơ sở dữ liệu. Vui lòng bấm nút <strong>QUAY MAY MẮN NGAY</strong> ở ô bên cạnh để nhận kết quả.
              </p>
              <button
                onClick={() => setCurrentParticipant(null)}
                className="px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 transition-all border border-slate-700"
              >
                Đăng ký lại thông tin khác
              </button>
            </div>
          ) : (
            <RegistrationForm onSuccess={handleRegisterSuccess} />
          )}
        </div>
      </section>

      {/* Luxury Redesigned Glassmorphic Footer */}
      <footer className="relative rounded-3xl glass-panel-gold p-6 sm:p-10 space-y-8 border border-amber-500/30 overflow-hidden shadow-[0_0_50px_rgba(245,158,11,0.1)]">
        {/* Top Glow Accent Bar */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-amber-400 to-transparent" />

        {/* Footer Main 3-Column Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
          {/* Column 1: Brand & Web Link */}
          <div className="space-y-3.5">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.3)]">
                <Crown className="w-5 h-5 text-amber-300" />
              </div>
              <span className="text-lg font-black tracking-tight text-white">
                SANGDEV<span className="text-amber-400">.ONLINE</span>
              </span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Hệ thống vòng quay may mắn tri ân khách hàng uy tín, bảo mật cao cấp với công nghệ mã hóa ngẫu nhiên trên Server và xác thực thông tin 100%.
            </p>
            <div>
              <a
                href="https://sangdev.online/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/40 text-xs font-bold transition-all active:scale-95"
              >
                <Globe className="w-4 h-4 text-amber-400" />
                Truy Cập sangdev.online <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {/* Column 2: Official Zalo Community */}
          <div className="space-y-3.5">
            <div className="flex items-center gap-2 text-white font-extrabold text-sm">
              <MessageCircle className="w-4.5 h-4.5 text-indigo-400 shrink-0" />
              <span>CỘNG ĐỒNG ZALO CHÍNH THỨC</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Nhận thông báo danh sách người trúng giải đã được Admin duyệt và giải đáp hỗ trợ trực tiếp.
            </p>
            <div>
              <a
                href="https://zalo.me/g/ocwdspdydwcdkg3znna0"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-200 border border-indigo-400/40 text-xs font-bold transition-all active:scale-95"
              >
                💬 Tham Gia Nhóm Zalo <ExternalLink className="w-3.5 h-3.5 text-indigo-300" />
              </a>
            </div>
          </div>

          {/* Column 3: Security & Server Invariants */}
          <div className="space-y-3.5">
            <div className="flex items-center gap-2 text-white font-extrabold text-sm">
              <ShieldCheck className="w-4.5 h-4.5 text-emerald-400 shrink-0" />
              <span>BẢO MẬT & QUY ĐỊNH HỆ THỐNG</span>
            </div>
            <div className="space-y-2 text-xs text-slate-300">
              <div className="flex items-center gap-2 text-[11px] bg-slate-900/80 px-3 py-1.5 rounded-lg border border-slate-800">
                <Cpu className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Server Crypto RNG (crypto.randomInt)</span>
              </div>
              <div className="flex items-center gap-2 text-[11px] bg-slate-900/80 px-3 py-1.5 rounded-lg border border-slate-800">
                <Lock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Turso Atomic Lock (Khóa cứng 50/5)</span>
              </div>
              <div className="flex items-center gap-2 text-[11px] bg-slate-900/80 px-3 py-1.5 rounded-lg border border-slate-800">
                <Sparkles className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                <span>SSE Realtime Broadcast 0ms Event Push</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Copyright & Credit Bar */}
        <div className="pt-6 border-t border-amber-500/20 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span className="font-semibold text-slate-300">Hệ Thống Đang Hoạt Động Online</span>
          </div>

          <div className="text-center sm:text-right text-slate-400 text-[11px]">
            © 2026 Bản quyền thuộc về{" "}
            <a
              href="https://sangdev.online/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-amber-400 font-extrabold hover:underline"
            >
              sangdev.online
            </a>
            . Tất cả quyền được bảo lưu.
          </div>
        </div>
      </footer>
    </main>
  );
}
