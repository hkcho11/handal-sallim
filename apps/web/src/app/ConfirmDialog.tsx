"use client";

import { useEffect } from "react";

export function ConfirmDialog({
  open, title, message, confirmLabel = "확인", cancelLabel = "취소",
  danger = false, busy = false, onConfirm, onCancel,
}: {
  open: boolean;
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !busy) onCancel(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, busy, onCancel]);

  if (!open) return null;

  const accent = danger ? "var(--color-danger)" : "var(--color-point)";

  return (
    <div
      data-no-ptr
      onClick={busy ? undefined : onCancel}
      style={{
        position: "fixed", inset: 0, zIndex: 300,
        background: "rgba(0,0,0,0.45)",
        display: "flex", alignItems: "center", justifyContent: "center",
        padding: 24,
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%", maxWidth: 340,
          background: "var(--color-card)", borderRadius: 22,
          padding: "26px 22px 20px",
          boxShadow: "0 12px 40px rgba(0,0,0,0.18)",
          animation: "dialog-pop 0.18s ease-out",
        }}
      >
        <p id="confirm-title" style={{ fontSize: 18, fontWeight: 700, marginBottom: message ? 8 : 22, wordBreak: "keep-all" }}>
          {title}
        </p>
        {message && (
          <p style={{ fontSize: 14, color: "var(--color-text-secondary)", lineHeight: 1.5, marginBottom: 22, wordBreak: "keep-all", whiteSpace: "pre-line" }}>
            {message}
          </p>
        )}
        <div style={{ display: "flex", gap: 10 }}>
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            style={{
              flex: 1, height: 50, borderRadius: 14, fontSize: 15, fontWeight: 600,
              background: "var(--color-bg)", color: "var(--color-text)",
            }}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            style={{
              flex: 1, height: 50, borderRadius: 14, fontSize: 15, fontWeight: 600,
              background: busy ? "var(--color-border)" : accent, color: "#fff",
              cursor: busy ? "not-allowed" : "pointer",
            }}
          >
            {busy ? "처리 중..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
