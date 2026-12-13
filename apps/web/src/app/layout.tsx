import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import { PullToRefresh } from "./PullToRefresh";

export const metadata: Metadata = {
  title: "한달살림",
  description: "샛별가계부 모바일 웹앱",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#f2f4f6",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <PullToRefresh />
        <div style={{ paddingBottom: "var(--bottom-nav-height)" }}>{children}</div>
        <nav
          style={{
            position: "fixed",
            bottom: 0,
            left: 0,
            right: 0,
            height: "var(--bottom-nav-height)",
            background: "var(--color-card)",
            borderTop: "1px solid var(--color-border)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-around",
          }}
        >
          <Link
            href="/"
            style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2, fontSize: 11, color: "var(--color-text-secondary)" }}
          >
            <span style={{ fontSize: 20 }}>📋</span>
            대시보드
          </Link>
          <Link
            href="/new"
            style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2, fontSize: 11, color: "var(--color-text-secondary)" }}
          >
            <span style={{ fontSize: 20 }}>✏️</span>
            입력
          </Link>
        </nav>
      </body>
    </html>
  );
}
