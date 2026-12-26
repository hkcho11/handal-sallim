"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import DashboardLoading from "./loading";
import CalendarLoading from "./calendar/loading";
import FormLoading from "./new/loading";

const THRESHOLD = 40; // 감쇠(0.5배)된 표시 거리가 이 값 이상이면 새로고침 (손가락 약 80px)
const MAX_PULL = 110;

// 페이지 맨 위에서 아래로 당기면 서버 데이터를 다시 불러온다 (router.refresh).
// 입력 중인 폼 상태는 유지된다. 바텀시트·다이얼로그(data-no-ptr) 안에서는 동작하지 않는다.
export function PullToRefresh() {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [pull, setPull] = useState(0);
  const startY = useRef<number | null>(null);
  const startX = useRef(0);
  const pullRef = useRef(0);
  const busy = useRef(false);

  useEffect(() => { busy.current = pending; }, [pending]);
  const onLogin = pathname === "/login";

  useEffect(() => {
    function onStart(e: TouchEvent) {
      const target = e.target as Element | null;
      if (busy.current || window.scrollY > 0 || target?.closest("[data-no-ptr]")) {
        startY.current = null;
        return;
      }
      startY.current = e.touches[0].clientY;
      startX.current = e.touches[0].clientX;
    }
    function onMove(e: TouchEvent) {
      if (startY.current === null) return;
      const dy = e.touches[0].clientY - startY.current;
      const dx = Math.abs(e.touches[0].clientX - startX.current);
      if (dy <= 0 || dx > dy) { // 위로 스크롤하거나 가로 스와이프(캐러셀)면 무시
        pullRef.current = 0;
        setPull(0);
        return;
      }
      const eased = Math.min(MAX_PULL, dy * 0.5);
      pullRef.current = eased;
      setPull(eased);
    }
    function onEnd() {
      if (startY.current === null) return;
      startY.current = null;
      const reached = pullRef.current >= THRESHOLD;
      pullRef.current = 0;
      setPull(0);
      if (reached) startTransition(() => router.refresh());
    }
    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchmove", onMove, { passive: true });
    window.addEventListener("touchend", onEnd);
    window.addEventListener("touchcancel", onEnd);
    return () => {
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onEnd);
      window.removeEventListener("touchcancel", onEnd);
    };
  }, [router]);

  // 새로고침 중에는 현재 화면의 스켈레톤으로 덮는다 (스피너/문구 대신)
  if (onLogin) return null;

  if (pending) {
    return (
      <div
        data-no-ptr
        aria-busy="true"
        style={{
          position: "fixed", inset: 0, bottom: "var(--bottom-nav-height)", zIndex: 240,
          background: "var(--color-bg)", overflow: "hidden",
        }}
      >
        {pathname.startsWith("/new") ? <FormLoading /> : pathname.startsWith("/calendar") ? <CalendarLoading /> : <DashboardLoading />}
      </div>
    );
  }

  const visible = pull > 8;
  const ready = pull >= THRESHOLD;
  const y = Math.min(pull, MAX_PULL) - 24;

  if (!visible) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: "fixed", top: 0, left: "50%", zIndex: 250,
        transform: `translate(-50%, ${y}px)`,
        transition: pull ? "none" : "transform 0.2s",
        background: "var(--color-card)", color: ready ? "var(--color-point)" : "var(--color-text-secondary)",
        padding: "9px 16px", borderRadius: 22, fontSize: 13, fontWeight: 600,
        boxShadow: "0 4px 14px rgba(0,0,0,0.12)", pointerEvents: "none",
      }}
    >
      {ready ? "놓으면 새로고침" : "아래로 당겨 새로고침"}
    </div>
  );
}
