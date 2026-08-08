# 📡 API Documentation — Lucky Spin System

All API routes strictly validate request inputs, enforce rate limiting, and execute database transactions server-side.

---

## 1. Participant Registration

### `POST /api/register`

Registers a new participant into the database.

#### Request Body
```json
{
  "fullName": "Nguyễn Văn A",
  "email": "nguyenvana@gmail.com",
  "phone": "0912345678",
  "zaloConfirmed": true,
  "termsAccepted": true,
  "turnstileToken": "0.xxxxxx..."
}
```

#### Validations
- `email`: Must be a valid Gmail ending with `@gmail.com`.
- `phone`: Must match Vietnam phone format (`03`, `05`, `07`, `08`, `09` + 8 digits).
- `zaloConfirmed`: Must be `true`.
- `turnstileToken`: Verified via Cloudflare Turnstile API.
- Unique check: Email and Phone must not exist in `participants`.
- Hard cap: Total registered must be `< 50`.

#### Successful Response (`200 OK`)
```json
{
  "success": true,
  "participant": {
    "id": "part_1723123456_a1b2c3",
    "fullName": "Nguyễn Văn A",
    "email": "nguyenvana@gmail.com",
    "phone": "0912345678",
    "status": "REGISTERED"
  }
}
```

---

## 2. Server-Controlled Spin Execution

### `POST /api/spin`

Decides spin outcome server-side using `crypto.randomInt()`.

#### Request Body
```json
{
  "participantId": "part_1723123456_a1b2c3",
  "requestId": "spin_req_998877"
}
```

#### Response (`200 OK`)
```json
{
  "success": true,
  "result": "WINNER", // or "NON_WINNER"
  "status": "PENDING_REVIEW", // or "NON_WINNER"
  "participantId": "part_1723123456_a1b2c3"
}
```

---

## 3. Real-Time Status Endpoints

### `GET /api/status`
Returns current campaign counters.

#### Response (`200 OK`)
```json
{
  "totalRegistered": 37,
  "maxParticipants": 50,
  "pendingReview": 4,
  "approvedWinners": 3,
  "rejectedCount": 1,
  "remainingSlots": 2,
  "maxWinners": 5,
  "status": "OPEN"
}
```

### `GET /api/status/stream`
Server-Sent Events (SSE) live connection pushing instantaneous JSON events when state changes occur.

---

## 4. Telegram Webhook Callback

### `POST /api/telegram/webhook`

Handles Telegram Bot inline button callbacks (`approve_{id}` or `reject_{id}`).

- Header: `X-Telegram-Bot-Api-Secret-Token` matched against `TELEGRAM_WEBHOOK_SECRET`.
- On APPROVE: Updates status to `APPROVED`, sends winner email via Resend.
- On REJECT: Updates status to `REJECTED`, reclaims slot back to available pool.
