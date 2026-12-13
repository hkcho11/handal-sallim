import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE, SESSION_MAX_AGE, createSessionToken } from "@/lib/auth/session";

function digest(s: string): Buffer {
  return createHash("sha256").update(s).digest();
}

export async function POST(request: NextRequest) {
  const expected = process.env.APP_PASSWORD;
  if (!expected) {
    return NextResponse.json({ error: "서버에 접근 암호가 설정되지 않았습니다" }, { status: 503 });
  }

  let password = "";
  try {
    const body = (await request.json()) as { password?: unknown };
    if (typeof body.password === "string") password = body.password;
  } catch {
    return NextResponse.json({ error: "요청 본문이 올바르지 않습니다" }, { status: 400 });
  }

  if (!timingSafeEqual(digest(password), digest(expected))) {
    await new Promise((r) => setTimeout(r, 800)); // 무차별 대입 속도를 늦춘다
    return NextResponse.json({ error: "암호가 맞지 않아요" }, { status: 401 });
  }

  const token = await createSessionToken();
  if (!token) return NextResponse.json({ error: "세션을 만들 수 없습니다" }, { status: 500 });

  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
  return res;
}
