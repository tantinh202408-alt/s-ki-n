"use client";

import { useEffect, useState } from "react";
import { ShieldCheck, Clock, Lock, RefreshCw, Users } from "lucide-react";
import { GameStatusData } from "@/components/LiveStats";

interface ParticipantRecord {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  zalo_confirmed: number;
  status: string;
  spin_result: string | null;
  created_at: string;
  updated_at: string;
}

interface AuditLogRecord {
  id: string;
  actor: string;
  action: string;
  entity_type: string;
  entity_id: string;
  metadata: string;
  created_at: string;
}

export default function AdminPage() {
  const [authenticated, setAuthenticated] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);

  const [status, setStatus] = useState<GameStatusData | null>(null);
  const [participants, setParticipants] = useState<ParticipantRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/data");
      const data = await res.json();

      if (res.ok && data.status) {
        setAuthenticated(true);
        setStatus(data.status);
        setParticipants(data.participants || []);
        setAuditLogs(data.auditLogs || []);
      } else if (res.status === 401) {
        setAuthenticated(false);
      }
    } catch (err) {
      console.error("Fetch admin data error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: passwordInput }),
      });

      const data = await res.json();

      if (!res.ok || data.error) {
        setLoginError(data.error || "Mật khẩu không đúng");
        return;
      }

      setAuthenticated(true);
      fetchAdminData();
    } catch (err) {
      setLoginError("Lỗi kết nối máy chủ");
    }
  };

  const handleApprove = async (participantId: string) => {
    setActionLoading(participantId);
    setActionMsg(null);
    try {
      const res = await fetch("/api/admin/winner/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ participantId }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        setActionMsg(`❌ ${data.error || "Thất bại"}`);
      } else {
        setActionMsg("✅ Đã phê duyệt người trúng giải!");
        fetchAdminData();
      }
    } catch (err) {
      setActionMsg("❌ Lỗi kết nối máy chủ");
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (participantId: string) => {
    setActionLoading(participantId);
    setActionMsg(null);
    try {
      const res = await fetch("/api/admin/winner/reject", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ participantId }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        setActionMsg(`❌ ${data.error || "Thất bại"}`);
      } else {
        setActionMsg("❌ Đã từ chối và trả lại suất giải!");
        fetchAdminData();
      }
    } catch (err) {
      setActionMsg("❌ Lỗi kết nối máy chủ");
    } finally {
      setActionLoading(null);
    }
  };

  if (!authenticated) {
    return (
      <main className="min-h-screen flex items-center justify-center p-3 sm:p-4">
        <div className="w-full max-w-md p-6 sm:p-8 rounded-3xl glass-card-gold space-y-5 sm:space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 mx-auto rounded-full bg-amber-500/20 flex items-center justify-center text-amber-400">
              <Lock className="w-6 h-6" />
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-white">BẢNG QUẢN TRỊ ADMIN</h1>
            <p className="text-xs text-slate-300">Vui lòng nhập mật khẩu quản trị viên để đăng nhập</p>
          </div>

          {loginError && (
            <p className="text-rose-400 text-xs bg-rose-950/80 p-3 rounded-xl border border-rose-800 text-center">
              {loginError}
            </p>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">MẬT KHẨU ADMIN</label>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-amber-400 text-base sm:text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3.5 rounded-xl gold-button font-bold text-sm"
            >
              ĐĂNG NHẬP ADMIN
            </button>
          </form>
        </div>
      </main>
    );
  }

  const pendingParticipants = participants.filter((p) => p.status === "PENDING_REVIEW");

  return (
    <main className="min-h-screen p-3 sm:p-6 md:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Admin Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-6 rounded-2xl sm:rounded-3xl glass-card">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 sm:w-6 sm:h-6 text-amber-400 shrink-0" />
            <h1 className="text-xl sm:text-2xl font-black text-white">ADMIN DASHBOARD</h1>
          </div>
          <p className="text-xs text-slate-400">
            Hệ thống quản lý người tham gia, duyệt giải thưởng và theo dõi Audit Logs.
          </p>
        </div>
        <button
          onClick={fetchAdminData}
          disabled={loading}
          className="flex items-center gap-1.5 px-3 py-2 sm:px-4 sm:py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white transition-all"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Làm Mới
        </button>
      </header>

      {actionMsg && (
        <div className="p-3.5 rounded-xl bg-slate-900 border border-amber-500/40 text-amber-300 text-xs sm:text-sm font-semibold flex items-center justify-between">
          <span>{actionMsg}</span>
          <button onClick={() => setActionMsg(null)} className="text-xs text-slate-400 hover:text-white px-2">
            Đóng
          </button>
        </div>
      )}

      {/* Metrics Row */}
      {status && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-2.5 sm:gap-4">
          <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl glass-card">
            <div className="text-[10px] sm:text-xs text-slate-400 mb-0.5">TỔNG ĐĂNG KÝ</div>
            <div className="text-lg sm:text-2xl font-bold text-white">{status.totalRegistered} / 50</div>
          </div>
          <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl glass-card border-l-4 border-l-amber-500">
            <div className="text-[10px] sm:text-xs text-amber-400 mb-0.5">CHỜ DUYỆT</div>
            <div className="text-lg sm:text-2xl font-bold text-amber-400">{status.pendingReview}</div>
          </div>
          <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl glass-card border-l-4 border-l-emerald-500">
            <div className="text-[10px] sm:text-xs text-emerald-400 mb-0.5">ĐÃ DUYỆT</div>
            <div className="text-lg sm:text-2xl font-bold text-emerald-400">{status.approvedWinners} / 5</div>
          </div>
          <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl glass-card border-l-4 border-l-rose-500">
            <div className="text-[10px] sm:text-xs text-rose-400 mb-0.5">ĐÃ TỪ CHỐI</div>
            <div className="text-lg sm:text-2xl font-bold text-rose-400">{status.rejectedCount}</div>
          </div>
          <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl glass-card-gold border-l-4 border-l-amber-400 col-span-2 md:col-span-1">
            <div className="text-[10px] sm:text-xs text-amber-300 mb-0.5">GIẢI CÒN LẠI</div>
            <div className="text-lg sm:text-2xl font-bold text-amber-300">{status.remainingSlots}</div>
          </div>
        </div>
      )}

      {/* Pending Winners Approval Queue */}
      <section className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl glass-card-gold space-y-3 sm:space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400 shrink-0" />
            <h2 className="text-sm sm:text-lg font-bold text-white">DANH SÁCH CHỜ DUYỆT (PENDING_REVIEW)</h2>
          </div>
          <span className="text-[10px] sm:text-xs px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-semibold border border-amber-500/30">
            {pendingParticipants.length} CẦN XỬ LÝ
          </span>
        </div>

        {pendingParticipants.length === 0 ? (
          <p className="text-xs text-slate-400 py-4 text-center">Không có người trúng giải nào đang chờ duyệt.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300 min-w-[600px]">
              <thead className="bg-slate-900/80 text-amber-300 uppercase tracking-wider">
                <tr>
                  <th className="p-2.5">Họ và tên</th>
                  <th className="p-2.5">Email</th>
                  <th className="p-2.5">Số điện thoại</th>
                  <th className="p-2.5">Thời gian</th>
                  <th className="p-2.5 text-right">Hành động Admin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {pendingParticipants.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-900/40">
                    <td className="p-2.5 font-semibold text-white">{p.full_name}</td>
                    <td className="p-2.5">{p.email}</td>
                    <td className="p-2.5 font-mono">{p.phone}</td>
                    <td className="p-2.5 text-slate-400">{new Date(p.created_at).toLocaleString("vi-VN")}</td>
                    <td className="p-2.5 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        onClick={() => handleApprove(p.id)}
                        disabled={actionLoading === p.id}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] transition-all disabled:opacity-50"
                      >
                        ✅ APPROVE
                      </button>
                      <button
                        onClick={() => handleReject(p.id)}
                        disabled={actionLoading === p.id}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-[11px] transition-all disabled:opacity-50"
                      >
                        ❌ REJECT
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* All Participants Table */}
      <section className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl glass-card space-y-3 sm:space-y-4">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-400 shrink-0" />
          <h2 className="text-sm sm:text-lg font-bold text-white">TẤT CẢ NGƯỜI THAM GIA ({participants.length})</h2>
        </div>

        <div className="overflow-x-auto max-h-96">
          <table className="w-full text-left text-xs text-slate-300 min-w-[650px]">
            <thead className="bg-slate-900 text-slate-400 uppercase tracking-wider sticky top-0">
              <tr>
                <th className="p-2.5">Họ và tên</th>
                <th className="p-2.5">Email</th>
                <th className="p-2.5">Số điện thoại</th>
                <th className="p-2.5">Zalo</th>
                <th className="p-2.5">Trạng thái</th>
                <th className="p-2.5">Kết quả</th>
                <th className="p-2.5">Ngày tạo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {participants.map((p) => (
                <tr key={p.id} className="hover:bg-slate-900/40">
                  <td className="p-2.5 font-semibold text-white">{p.full_name}</td>
                  <td className="p-2.5">{p.email}</td>
                  <td className="p-2.5 font-mono">{p.phone}</td>
                  <td className="p-2.5">
                    <span className="text-emerald-400 font-semibold">✓ XN</span>
                  </td>
                  <td className="p-2.5">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        p.status === "APPROVED"
                          ? "bg-emerald-950 text-emerald-400 border border-emerald-800"
                          : p.status === "PENDING_REVIEW"
                          ? "bg-amber-950 text-amber-400 border border-amber-800"
                          : p.status === "REJECTED"
                          ? "bg-rose-950 text-rose-400 border border-rose-800"
                          : "bg-slate-800 text-slate-400"
                      }`}
                    >
                      {p.status}
                    </span>
                  </td>
                  <td className="p-2.5 font-semibold">
                    {p.spin_result || "Chưa quay"}
                  </td>
                  <td className="p-2.5 text-slate-400">{new Date(p.created_at).toLocaleString("vi-VN")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
