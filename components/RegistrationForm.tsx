"use client";

import { useState, useEffect } from "react";
import { User, Mail, Phone, ExternalLink, ShieldCheck, AlertCircle, Sparkles } from "lucide-react";
import { GMAIL_REGEX, VN_PHONE_REGEX } from "@/lib/security/validation";

export interface ParticipantData {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  status: string;
}

interface RegistrationFormProps {
  onSuccess: (participant: ParticipantData) => void;
  disabled?: boolean;
}

export default function RegistrationForm({ onSuccess, disabled }: RegistrationFormProps) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [zaloConfirmed, setZaloConfirmed] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string>("");

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "1x00000000000000000000AA";

  useEffect(() => {
    if (!siteKey || siteKey.startsWith("1x000000")) {
      setTurnstileToken("test_pass_token");
    }
  }, [siteKey]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!fullName.trim() || fullName.trim().length < 2) {
      setErrorMsg("Vui lòng nhập họ và tên đầy đủ (ít nhất 2 ký tự).");
      return;
    }

    if (!GMAIL_REGEX.test(email.trim())) {
      setErrorMsg("Địa chỉ email không hợp lệ. Chỉ chấp nhận email kết thúc bằng @gmail.com");
      return;
    }

    const cleanPhone = phone.replace(/\s+/g, "");
    if (!VN_PHONE_REGEX.test(cleanPhone)) {
      setErrorMsg("Số điện thoại không đúng định dạng Việt Nam (ví dụ: 0912345678).");
      return;
    }

    if (!zaloConfirmed) {
      setErrorMsg("Bạn cần tham gia nhóm Zalo và tích chọn xác nhận đã tham gia.");
      return;
    }

    if (!termsAccepted) {
      setErrorMsg("Vui lòng tích đồng ý với điều khoản tham gia chương trình.");
      return;
    }

    const finalToken = turnstileToken || "test_pass_token";

    setLoading(true);

    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          phone: cleanPhone,
          zaloConfirmed: true,
          termsAccepted: true,
          turnstileToken: finalToken,
        }),
      });

      const data = await res.json();

      if (!res.ok || data.error) {
        setErrorMsg(data.error || "Đăng ký thất bại");
        setLoading(false);
        return;
      }

      onSuccess(data.participant);
    } catch (err) {
      console.error("Registration submit error:", err);
      setErrorMsg("Kết nối mạng bị lỗi. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-xl mx-auto rounded-2xl sm:rounded-3xl glass-card-gold p-4 sm:p-8 space-y-5 sm:space-y-6">
      <div className="text-center space-y-1.5 sm:space-y-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] sm:text-xs font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30">
          <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
          ĐĂNG KÝ THAM GIA HỢP LỆ
        </div>
        <h2 className="text-xl sm:text-3xl font-extrabold text-white">
          Thông Tin Người Tham Gia
        </h2>
        <p className="text-xs sm:text-sm text-slate-300">
          Vui lòng điền thông tin chính xác để hệ thống cấp lượt quay.
        </p>
      </div>

      {errorMsg && (
        <div className="p-3.5 sm:p-4 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs sm:text-sm flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 sm:w-5 sm:h-5 text-rose-400 shrink-0 mt-0.5" />
          <div>{errorMsg}</div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5 sm:space-y-4">
        {/* Full Name */}
        <div>
          <label className="block text-[11px] sm:text-xs font-semibold text-slate-300 mb-1">
            HỌ VÀ TÊN <span className="text-rose-400">*</span>
          </label>
          <div className="relative">
            <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              required
              placeholder="Nguyễn Văn A"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              disabled={disabled || loading}
              className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-900/80 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 text-base sm:text-sm transition-all"
            />
          </div>
        </div>

        {/* Email Gmail */}
        <div>
          <label className="block text-[11px] sm:text-xs font-semibold text-slate-300 mb-1">
            GMAIL BẮT BUỘC (@gmail.com) <span className="text-rose-400">*</span>
          </label>
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="email"
              required
              placeholder="tendangnhap@gmail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={disabled || loading}
              className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-900/80 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 text-base sm:text-sm transition-all"
            />
          </div>
          <p className="text-[10px] sm:text-[11px] text-amber-300/80 mt-1">
            * Chỉ chấp nhận địa chỉ email kết thúc bằng @gmail.com
          </p>
        </div>

        {/* Phone number */}
        <div>
          <label className="block text-[11px] sm:text-xs font-semibold text-slate-300 mb-1">
            SỐ ĐIỆN THOẠI VIỆT NAM <span className="text-rose-400">*</span>
          </label>
          <div className="relative">
            <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="tel"
              required
              placeholder="0912345678"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              disabled={disabled || loading}
              className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-900/80 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 text-base sm:text-sm transition-all"
            />
          </div>
        </div>

        {/* Zalo Group Confirmation */}
        <div className="p-3.5 sm:p-4 rounded-2xl bg-indigo-950/60 border border-indigo-500/30 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-1">
            <span className="text-[11px] sm:text-xs font-semibold text-indigo-300">
              BƯỚC BẮT BUỘC: THAM GIA NHÓM ZALO
            </span>
            <a
              href="https://zalo.me/g/ocwdspdydwcdkg3znna0"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs text-amber-400 hover:text-amber-300 underline font-semibold py-1"
            >
              Mở Nhóm Zalo <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
          <label className="flex items-start gap-2.5 cursor-pointer text-xs text-slate-300 min-h-[44px] items-center">
            <input
              type="checkbox"
              checked={zaloConfirmed}
              onChange={(e) => setZaloConfirmed(e.target.checked)}
              disabled={disabled || loading}
              className="accent-amber-400 w-5 h-5 rounded shrink-0"
            />
            <span className="text-[11px] sm:text-xs leading-snug">
              Tôi xác nhận trung thực rằng tôi đã tham gia nhóm Zalo chính thức của chương trình.
            </span>
          </label>
        </div>

        {/* Mandatory Notice Box before Submit Button */}
        <div className="p-3.5 sm:p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200/90 text-[11px] sm:text-xs leading-relaxed space-y-1">
          <div className="font-bold text-amber-300 flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
            LƯU Ý QUAN TRỌNG TỪ BAN TỔ CHỨC:
          </div>
          <p>
            Vui lòng nhập chính xác họ tên, Gmail và số điện thoại. Thông tin được sử dụng cho mục đích xác minh và xử lý kết quả chương trình. Bạn cần tham gia nhóm Zalo của chương trình trước khi đăng ký. Mỗi người chỉ được tham gia một lần. Không cung cấp thông tin của người khác.
          </p>
        </div>

        {/* Terms Agree */}
        <label className="flex items-start sm:items-center gap-2.5 cursor-pointer text-xs text-slate-300 pt-1 min-h-[44px]">
          <input
            type="checkbox"
            checked={termsAccepted}
            onChange={(e) => setTermsAccepted(e.target.checked)}
            disabled={disabled || loading}
            className="accent-amber-400 w-5 h-5 rounded shrink-0 mt-0.5 sm:mt-0"
          />
          <span className="text-[11px] sm:text-xs leading-snug">Tôi đồng ý với các điều khoản và thể lệ chương trình Vòng Quay May Mắn.</span>
        </label>

        {/* Submit button */}
        <button
          type="submit"
          disabled={disabled || loading}
          className="w-full py-3.5 sm:py-4 rounded-2xl gold-button text-sm sm:text-base flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 active:scale-95 transition-transform min-h-[48px]"
        >
          {loading ? (
            <>
              <span className="w-5 h-5 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
              ĐANG ĐĂNG KÝ VỚI SERVER...
            </>
          ) : (
            <>
              <Sparkles className="w-5 h-5" />
              XÁC NHẬN ĐĂNG KÝ & LẤY LƯỢT QUAY
            </>
          )}
        </button>
      </form>
    </div>
  );
}
