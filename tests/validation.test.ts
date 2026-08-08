import { describe, it, expect } from "vitest";
import { RegistrationSchema, GMAIL_REGEX, VN_PHONE_REGEX } from "@/lib/security/validation";
import { verifyTurnstileToken } from "@/lib/security/turnstile";

describe("Validation & Security Unit Tests", () => {
  it("should validate Gmail domain strictly", () => {
    expect(GMAIL_REGEX.test("user@gmail.com")).toBe(true);
    expect(GMAIL_REGEX.test("User.Name+alias@gmail.com")).toBe(true);
    expect(GMAIL_REGEX.test("user@yahoo.com")).toBe(false);
    expect(GMAIL_REGEX.test("user@gmail.com.vn")).toBe(false);
    expect(GMAIL_REGEX.test("user@hotmail.com")).toBe(false);
  });

  it("should validate Vietnam phone numbers strictly", () => {
    expect(VN_PHONE_REGEX.test("0912345678")).toBe(true);
    expect(VN_PHONE_REGEX.test("0389876543")).toBe(true);
    expect(VN_PHONE_REGEX.test("0851234567")).toBe(true);
    expect(VN_PHONE_REGEX.test("0123456789")).toBe(false); // 01 is obsolete
    expect(VN_PHONE_REGEX.test("1234567890")).toBe(false);
    expect(VN_PHONE_REGEX.test("091234567")).toBe(false); // only 9 digits
  });

  it("should pass registration schema with valid inputs", () => {
    const validData = {
      fullName: "Nguyễn Văn A",
      email: "nguyenvana@gmail.com",
      phone: "0912345678",
      zaloConfirmed: true,
      termsAccepted: true,
      turnstileToken: "test_token",
    };
    const res = RegistrationSchema.safeParse(validData);
    expect(res.success).toBe(true);
  });

  it("should reject registration schema with non-gmail email", () => {
    const invalidData = {
      fullName: "Nguyễn Văn B",
      email: "nguyenvanb@outlook.com",
      phone: "0912345678",
      zaloConfirmed: true,
      termsAccepted: true,
      turnstileToken: "test_token",
    };
    const res = RegistrationSchema.safeParse(invalidData);
    expect(res.success).toBe(false);
  });

  it("should handle test turnstile tokens correctly", async () => {
    const passRes = await verifyTurnstileToken("test_pass_token");
    expect(passRes.success).toBe(true);

    const failRes = await verifyTurnstileToken("test_fail_token");
    expect(failRes.success).toBe(false);
  });
});
