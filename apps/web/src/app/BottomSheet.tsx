"use client";

export function BottomSheet({ open, onClose, title, children }: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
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
        <div style={{ overflowY: "auto", flex: 1, paddingBottom: 36 }}>
          {children}
        </div>
      </div>
    </>
  );
}
