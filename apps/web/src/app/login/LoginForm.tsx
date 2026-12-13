"use client";

import { useState } from "react";

export function LoginForm({ next }: { next: string }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!password || busy) return;
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        throw new Error(data.error ?? "로그인 실패");
      }
      window.location.replace(next); // 쿠키가 적용된 상태로 새로 불러온다
    } catch (err) {
      setError(err instanceof Error ? err.message : "오류가 발생했습니다");
      setBusy(false);
    }
  }

  return (
    <main style={{ minHeight: "100dvh", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
      <form
        onSubmit={submit}
        style={{
          width: "100%", maxWidth: 360, background: "var(--color-card)", borderRadius: 22,
          padding: "32px 24px 24px", boxShadow: "0 1px 6px rgba(0,0,0,0.05)",
        }}
      >
        <p style={{ fontSize: 28, marginBottom: 6 }} aria-hidden>🔒</p>
        <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 6 }}>한달살림</h1>
        <p style={{ fontSize: 14, color: "var(--color-text-secondary)", marginBottom: 22 }}>
          접근 암호를 입력해 주세요
        </p>
        <input
          type="password"
          autoComplete="current-password"
          autoFocus
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="접근 암호"
          disabled={busy}
          style={{
            width: "100%", height: 50, padding: "0 14px", marginBottom: 12,
            border: `1.5px solid ${error ? "var(--color-danger)" : "var(--color-border)"}`,
            borderRadius: 12, fontSize: 16, background: "var(--color-card)", color: "var(--color-text)",
          }}
        />
        {error && <p role="alert" style={{ color: "var(--color-danger)", fontSize: 14, marginBottom: 12 }}>{error}</p>}
        <button
          type="submit"
          disabled={busy || !password}
          style={{
            width: "100%", height: 52, borderRadius: 14, fontSize: 16, fontWeight: 600, color: "#fff",
            background: busy || !password ? "var(--color-border)" : "var(--color-point)",
            cursor: busy || !password ? "not-allowed" : "pointer",
          }}
        >
          {busy ? "확인 중..." : "들어가기"}
        </button>
      </form>
    </main>
  );
}
