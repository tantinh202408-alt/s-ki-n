import { z } from "zod";

// Vietnam phone regex format (03x, 05x, 07x, 08x, 09x followed by 8 digits)
export const VN_PHONE_REGEX = /^(03|05|07|08|09)\d{8}$/;

// Gmail regex strictly ending with @gmail.com
export const GMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@gmail\.com$/i;

export const RegistrationSchema = z.object({
  fullName: z
    .string()
    .min(2, "Họ và tên phải có ít nhất 2 ký tự")
    .max(100, "Họ và tên không vượt quá 100 ký tự")
    .transform((val) => val.trim()),
  
  email: z
    .string()
    .email("Email không hợp lệ")
    .refine((val) => GMAIL_REGEX.test(val), {
      message: "Chỉ chấp nhận địa chỉ email kết thúc bằng @gmail.com",
    })
    .transform((val) => val.trim().toLowerCase()),

  phone: z
    .string()
    .refine((val) => VN_PHONE_REGEX.test(val.replace(/\s+/g, "")), {
      message: "Số điện thoại Việt Nam không hợp lệ (ví dụ: 0912345678)",
    })
    .transform((val) => val.replace(/\s+/g, "")),

  zaloConfirmed: z.literal(true, {
    errorMap: () => ({ message: "Bạn phải xác nhận đã tham gia nhóm Zalo chương trình" }),
  }),

  termsAccepted: z.literal(true, {
    errorMap: () => ({ message: "Bạn phải đồng ý với điều khoản chương trình" }),
  }),

  turnstileToken: z
    .string()
    .min(1, "Vui lòng hoàn thành xác minh CAPTCHA Cloudflare Turnstile"),
});

export type RegistrationInput = z.infer<typeof RegistrationSchema>;

export const SpinSchema = z.object({
  participantId: z.string().min(1, "Thiếu ID người tham gia"),
  requestId: z.string().min(1, "Thiếu idempotency key"),
});

export type SpinInput = z.infer<typeof SpinSchema>;
