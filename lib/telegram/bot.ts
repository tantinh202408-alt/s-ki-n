import { maskFullName, maskEmail, maskPhone } from "../security/auth";

export interface PendingWinnerNotification {
  participantId: string;
  fullName: string;
  email: string;
  phone: string;
  createdAt: string;
  requestId: string;
  remainingSlots: number;
}

/**
 * Sends a structured notification to the Telegram Admin Chat when a user wins a PENDING slot.
 */
export async function sendTelegramPendingWinnerAlert(
  data: PendingWinnerNotification
): Promise<boolean> {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_ADMIN_CHAT_ID;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://sangdev.online/";

  if (!botToken || !chatId) {
    console.warn("Telegram Bot token or Admin Chat ID not configured in environment variables. Skipping Telegram message.");
    return false;
  }

  const maskedName = maskFullName(data.fullName);
  const maskedEmailStr = maskEmail(data.email);
  const maskedPhoneStr = maskPhone(data.phone);

  const messageText = 
`🎉 *CÓ NGƯỜI TRÚNG GIẢI MỚI (CHỜ DUYỆT)*

*Participant ID:* \`${data.participantId}\`
*Họ và tên:* ${maskedName}
*Email:* ${maskedEmailStr}
*Số điện thoại:* ${maskedPhoneStr}
*Thời gian:* ${new Date(data.createdAt).toLocaleString("vi-VN")}
*Mã Request:* \`${data.requestId}\`
*Trạng thái:* \`PENDING_REVIEW\`
*Số giải còn lại (nếu duyệt):* ${data.remainingSlots - 1}/5

⚠️ _Chọn nút duyệt trực tiếp bên dưới (Chỉ dành cho Admin Telegram ID: ${chatId}) hoặc truy cập Web Admin:_`;

  const adminDashboardUrl = appUrl.endsWith("/") ? `${appUrl}admin` : `${appUrl}/admin`;

  const inlineKeyboard = {
    inline_keyboard: [
      [
        {
          text: "✅ APPROVE (Chấp nhận)",
          callback_data: `approve_${data.participantId}`,
        },
        {
          text: "❌ REJECT (Từ chối & Trả slot)",
          callback_data: `reject_${data.participantId}`,
        },
      ],
      [
        {
          text: "🌐 Mở Web Admin (Yêu cầu Mật Khẩu)",
          url: adminDashboardUrl,
        },
      ],
    ],
  };

  try {
    const res = await fetch(
      `https://api.telegram.org/bot${botToken}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text: messageText,
          parse_mode: "Markdown",
          reply_markup: inlineKeyboard,
        }),
      }
    );

    const json = await res.json();
    if (!json.ok) {
      console.error("Telegram API error response:", json);
      return false;
    }
    return true;
  } catch (err) {
    console.error("Failed to send Telegram alert:", err);
    return false;
  }
}

/**
 * Updates an existing Telegram message after admin action to prevent duplicate clicks.
 */
export async function updateTelegramMessageStatus(
  chatId: string | number,
  messageId: number,
  actionText: string
): Promise<void> {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  if (!botToken) return;

  try {
    await fetch(`https://api.telegram.org/bot${botToken}/editMessageReplyMarkup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        message_id: messageId,
        reply_markup: {
          inline_keyboard: [
            [
              {
                text: actionText,
                callback_data: "disabled_action",
              },
            ],
          ],
        },
      }),
    });
  } catch (err) {
    console.error("Failed to update Telegram message reply markup:", err);
  }
}
