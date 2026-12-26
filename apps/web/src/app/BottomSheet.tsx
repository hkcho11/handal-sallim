"use client";

import { useEffect } from "react";

// 시트가 열려 있는 동안 뒤 화면을 고정한다.
// iOS Safari는 overflow: hidden만으로는 터치 스크롤이 막히지 않아 body를 fixed로 둔다.
function useScrollLock(locked: boolean) {
  useEffect(() => {
    if (!locked) return;
    const { style } = document.body;
    const scrollY = window.scrollY;
    const href = window.location.href;
    style.position = "fixed";
    style.top = `-${scrollY}px`;
    style.left = "0";
    style.right = "0";
    return () => {
      style.position = style.top = style.left = style.right = "";
      // 시트에서 다른 화면으로 이동한 경우에는 이전 스크롤 위치를 되살리지 않는다
      if (window.location.href === href) window.scrollTo(0, scrollY);
    };
  }, [locked]);
}

export function BottomSheet({ open, onClose, title, children }: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  useScrollLock(open);

  return (
    <>
      <div
        data-no-ptr
        onClick={onClose}
        style={{
          position: "fixed", inset: 0,
          background: "rgba(0,0,0,0.45)",
          opacity: open ? 1 : 0,
          pointerEvents: open ? "auto" : "none",
          transition: "opacity 0.25s",
          zIndex: 200,
        }}
      />
      <div data-no-ptr style={{
        position: "fixed", left: 0, right: 0, bottom: 0,
        background: "var(--color-card)",
        borderRadius: "22px 22px 0 0",
        zIndex: 201,
        transform: open ? "translateY(0)" : "translateY(100%)",
        transition: "transform 0.3s cubic-bezier(0.32, 0.72, 0, 1)",
        maxHeight: "88vh",
        display: "flex",
        flexDirection: "column",
      }}>
        {/* 핸들 바 */}
        <div style={{ display: "flex", justifyContent: "center", padding: "14px 0 4px" }}>
          <div style={{ width: 40, height: 4, borderRadius: 2, background: "var(--color-border)" }} />
        </div>
        {/* 헤더 */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 20px 16px" }}>
          <span style={{ fontSize: 18, fontWeight: 700 }}>{title}</span>
          <button
            type="button"
            onClick={onClose}
            style={{
              width: 32, height: 32,
              display: "flex", alignItems: "center", justifyContent: "center",
              background: "var(--color-bg)", border: "none", borderRadius: "50%",
              fontSize: 18, color: "var(--color-text-secondary)", cursor: "pointer",
            }}
          >×</button>
        </div>
        <div style={{ overflowY: "auto", overscrollBehavior: "contain", flex: 1, paddingBottom: 36 }}>
          {children}
        </div>
      </div>
    </>
  );
}
