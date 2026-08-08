import { NextRequest, NextResponse } from "next/server";
import { verifyAdminPassword } from "@/lib/security/auth";

export async function POST(req: NextRequest) {
  try {
    const { password } = await req.json();

    if (!password || !verifyAdminPassword(password)) {
      return NextResponse.json({ error: "Mật khẩu quản trị viên không chính xác" }, { status: 401 });
    }

    const response = NextResponse.json({ success: true, message: "Đăng nhập thành công" });

    // Set secure HTTP-only cookie
    response.cookies.set({
      name: "admin_session",
      value: process.env.ADMIN_JWT_SECRET || "admin_logged_in_secret_token",
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24, // 24 hours
      path: "/",
    });

    return response;
  } catch (err) {
    return NextResponse.json({ error: "Lỗi đăng nhập admin" }, { status: 500 });
  }
}
