/**
 * Sends congratulations email via Resend API (server-side only)
 */
export async function sendWinnerEmail(
  toEmail: string,
  fullName: string
): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.RESEND_FROM_EMAIL || "noreply@vongquay.vn";

  if (!apiKey) {
    console.log(`[Resend Email Mock] Would send winner email to ${toEmail}`);
    return true;
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        subject: "🎉 Chúc mừng bạn đã trúng giải trong Chương Trình Vòng Quay May Mắn!",
        html: `
          <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #d97706;">Xin chào ${fullName},</h2>
            <p>Giải thưởng của bạn trong chương trình <strong>Vòng Quay May Mắn</strong> đã được Ban Tổ Chức phê duyệt thành công!</p>
            <p>Đội ngũ hỗ trợ sẽ liên hệ với bạn qua số điện thoại/Zalo đăng ký để hướng dẫn nhận giải.</p>
            <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
            <p style="font-size: 12px; color: #888;">Email này được gửi tự động. Vui lòng không trả lời trực tiếp.</p>
          </div>
        `,
      }),
    });

    return res.ok;
  } catch (err) {
    console.error("Resend email error:", err);
    return false;
  }
}
