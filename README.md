# 🎰 Production-Ready Web Lucky Spin System (Vòng Quay May Mắn)

A high-performance, security-hardened **Lucky Spin Application** built with **Next.js 15+ (App Router)**, **Node.js**, **Turso / libSQL**, **Server-Sent Events (SSE)**, **Cloudflare Turnstile**, and **Telegram Admin Integration**.

---

## 🌟 Core System Guarantees & Hard Limits

1. **Hard Participant Limit**: Strictly maximum **50 registered participants**. Registration automatically locks when reached (`FULL` state).
2. **Exact Winner Slots**: Exactly **5 winning slots** and **45 non-winning slots**. Winners never exceed 5.
3. **Server-Side RNG**: Spin results are decided strictly on the server using cryptographically secure `crypto.randomInt()`. Client cannot manipulate outcomes.
4. **Race-Condition-Proof**: Database transactions with Turso / libSQL ensure atomic state transitions across hundreds of concurrent registration and spin requests.
5. **No-Delay Real-time SSE**: Connected browser clients receive instant state updates (`totalRegistered`, `pendingReview`, `approvedWinners`, `remainingSlots`, `status`) via Server-Sent Events (SSE) `/api/status/stream`.
6. **Admin Review & Reclaimed Slots**: Winners transition to `PENDING_REVIEW` and trigger Telegram notifications with inline `[APPROVE]` and `[REJECT]` buttons. Rejecting a candidate instantly releases the slot back to the available pool.

---

## 🚀 Quick Start Guide

### Prerequisites
- Node.js v18.17+ or v20+ or v24+
- npm, pnpm, or yarn

### 1. Installation

```bash
# Clone or navigate into workspace directory
cd SPINSUKIEN

# Install dependencies
npm install
```

### 2. Environment Configuration

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

For local development with zero external setup, `.env.local` defaults to SQLite local file storage (`TURSO_DATABASE_URL=file:local.db`).

### 3. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.
Open [http://localhost:3000/admin](http://localhost:3000/admin) for the Admin Dashboard (default password: `adminsecret123`).

---

## 🧪 Running Concurrency & Integrity Tests

Run the full automated test suite covering input validation, rate limiting, idempotency, and concurrent race-condition stress testing:

```bash
npm test
```

---

## 📂 Project Directory Structure

```
├── app/
│   ├── admin/               # Admin Dashboard UI
│   ├── api/
│   │   ├── admin/           # Admin Authentication & Decision Endpoints
│   │   ├── register/        # POST Participant Registration Endpoint
│   │   ├── spin/            # POST Server-Side Spin Execution Endpoint
│   │   ├── status/          # GET Realtime Status REST Endpoint
│   │   ├── status/stream/   # GET Server-Sent Events (SSE) Real-time Stream
│   │   └── telegram/webhook/# POST Telegram Admin Bot Callback Webhook
│   ├── globals.css          # Dark Mode Glassmorphism & Gold Theme Styles
│   ├── layout.tsx           # Root Next.js App Layout
│   └── page.tsx             # Main Public Lucky Spin Page
├── components/
│   ├── LiveStats.tsx        # Real-time Counter Card Component
│   ├── RegistrationForm.tsx # Validation Form & Zalo Link Notice Component
│   └── SpinWheel.tsx        # Physics-based HTML5 Canvas Spin Wheel
├── lib/
│   ├── db/                  # Turso/libSQL Database Singleton & Migrations
│   ├── email/               # Resend API Server-Side Email Sender
│   ├── events/              # SSE Broadcaster Event Bus Singleton
│   ├── game/                # Server Engine & crypto.randomInt Spin Logic
│   ├── security/            # Zod Validation, Turnstile, Rate Limiter, Data Masking
│   └── telegram/            # Telegram Bot Notification & Inline Keyboard Handler
├── tests/
│   ├── concurrency.test.ts  # Stress & Concurrency Test Suite (50/5 Invariants)
│   └── validation.test.ts   # Unit Test Suite for Regex & Turnstile
├── .env.example             # Environment Variable Template (No Real Secrets!)
└── README.md
```

---

## 📜 Documentation References

- 📘 [API Documentation](API_DOCUMENTATION.md)
- 🔒 [Security & Operations Guide](SECURITY_DOCUMENTATION.md)
