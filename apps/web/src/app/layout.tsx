import type { Metadata, Viewport } from "next";
import "./globals.css";
import { PullToRefresh } from "./PullToRefresh";
import { BottomNav } from "./BottomNav";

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
        <BottomNav />
      </body>
    </html>
  );
}
