# 🔒 Security & Operations Manual — Lucky Spin System

---

## 1. Secret Protection & Environment Isolation

- No API keys, credentials, or tokens are ever embedded in client JavaScript bundles, HTML, or Git repositories.
- All secrets are loaded exclusively server-side via `process.env`.
- `.env.example` contains placeholders only.

---

## 2. Secret Rotation Policy & Instructions

If an environment secret (e.g. `TURSO_AUTH_TOKEN`, `TELEGRAM_BOT_TOKEN`, `RESEND_API_KEY`) is compromised, follow this procedure immediately:

### A. Rotate Turso Database Token
1. Run Turso CLI or access dashboard:
   ```bash
   turso db tokens revoke --all <database-name>
   turso db tokens create <database-name>
   ```
2. Update `TURSO_AUTH_TOKEN` in your hosting platform (Vercel / Cloudflare / Docker).
3. Restart application instances.

### B. Rotate Telegram Bot Token & Webhook Secret
1. Open [@BotFather](https://t.me/BotFather) on Telegram and select `/revoke` to issue a new bot token.
2. Update `TELEGRAM_BOT_TOKEN` in environment settings.
3. Re-register the webhook with the new secret token:
   ```bash
   curl -X POST "https://api.telegram.org/bot<NEW_BOT_TOKEN>/setWebhook" \
     -H "Content-Type: application/json" \
     -d '{
       "url": "https://your-domain.com/api/telegram/webhook",
       "secret_token": "<NEW_TELEGRAM_WEBHOOK_SECRET>"
     }'
   ```

---

## 3. Database Backup & Restore Guide

### Turso Cloud Database Backup
Turso performs automated point-in-time recovery and continuous WAL replication.
To create a manual dump:
```bash
turso db dump <database-name> > backup_$(date +%Y%m%d).sql
```

### Local SQLite Database Backup
```bash
# Backup local database file atomically
sqlite3 local.db ".backup 'backup_local.db'"

# Restore from backup
sqlite3 local.db ".restore 'backup_local.db'"
```

---

## 4. Telegram Admin Webhook Setup

1. Deploy your Next.js application to a public HTTPS domain (e.g. `https://vongquay.example.com`).
2. Set environment variables: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_ADMIN_CHAT_ID`, `TELEGRAM_WEBHOOK_SECRET`.
3. Configure webhook endpoint via cURL:
   ```bash
   curl -X POST "https://api.telegram.org/bot<YOUR_TELEGRAM_BOT_TOKEN>/setWebhook" \
     -H "Content-Type: application/json" \
     -d '{
       "url": "https://vongquay.example.com/api/telegram/webhook",
       "secret_token": "<YOUR_TELEGRAM_WEBHOOK_SECRET>"
     }'
   ```
4. Verify response: `{"ok":true,"result":true,"description":"Webhook was set"}`.

---

## 5. Defense-In-Depth Security Audit Checklist

- [x] **No Client Decision**: Winning decision is made 100% on server via `crypto.randomInt()`.
- [x] **Race Condition Prevention**: Enforced via atomic database batch transactions (`db.batch([...])`) and unique SQL indexes `(campaign_id, email)` and `(campaign_id, phone)`.
- [x] **Rate Limiting**: Rate limiter prevents brute force or request spamming on all endpoints.
- [x] **Data Privacy & Masking**: Telegram alerts mask sensitive details (`Nguyễn V***`, `n***@gmail.com`, `09******21`).
- [x] **Idempotency**: Spin request IDs ensure network retries never generate duplicate outcomes.
- [x] **CAPTCHA Server Verification**: Cloudflare Turnstile token validated server-side.
