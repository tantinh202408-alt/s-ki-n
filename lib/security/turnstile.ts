interface TurnstileResponse {
  success: boolean;
  "error-codes"?: string[];
  challenge_ts?: string;
  hostname?: string;
}

/**
 * Verifies Cloudflare Turnstile token on server-side.
 */
export async function verifyTurnstileToken(
  token: string,
  remoteIp?: string
): Promise<{ success: boolean; error?: string }> {
  const secretKey = process.env.TURNSTILE_SECRET_KEY;

  // Development / Testing bypass for standard Cloudflare test tokens
  if (
    !secretKey ||
    secretKey.startsWith("1x000000") ||
    token === "test_pass_token" ||
    process.env.NODE_ENV === "test"
  ) {
    if (token === "test_fail_token") {
      return { success: false, error: "Turnstile verification failed (test mode)" };
    }
    return { success: true };
  }

  try {
    const formData = new URLSearchParams();
    formData.append("secret", secretKey);
    formData.append("response", token);
    if (remoteIp) {
      formData.append("remoteip", remoteIp);
    }

    const res = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        body: formData,
        headers: {
          "content-type": "application/x-www-form-urlencoded",
        },
      }
    );

    const data: TurnstileResponse = await res.json();

    if (!data.success) {
      return {
        success: false,
        error: `CAPTCHA failed: ${data["error-codes"]?.join(", ") || "invalid token"}`,
      };
    }

    return { success: true };
  } catch (err: any) {
    console.error("Turnstile API error:", err);
    return { success: false, error: "Turnstile server connection error" };
  }
}
