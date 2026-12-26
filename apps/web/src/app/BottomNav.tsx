"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const linkStyle: React.CSSProperties = {
  display: "flex", flexDirection: "column", alignItems: "center", gap: 2,
  fontSize: 11, color: "var(--color-text-secondary)",
};

export function BottomNav() {
  if (usePathname() === "/login") return null;
  return (
    <nav
      style={{
        position: "fixed", bottom: 0, left: 0, right: 0, height: "var(--bottom-nav-height)",
        background: "var(--color-card)", borderTop: "1px solid var(--color-border)",
        display: "flex", alignItems: "center", justifyContent: "space-around",
      }}
    >
      <Link href="/" style={linkStyle}>
        <span style={{ fontSize: 20 }}>📋</span>
        대시보드
      </Link>
      <Link href="/calendar" style={linkStyle}>
        <span style={{ fontSize: 20 }}>📅</span>
        캘린더
      </Link>
      <Link href="/new" style={linkStyle}>
        <span style={{ fontSize: 20 }}>✏️</span>
        입력
      </Link>
    </nav>
  );
}
